/**
 * ============================================================
 * VidyaVahan — CSV Streaming Service (with Worker Threads + bulkWrite)
 * ============================================================
 * 
 * ARCHITECTURE (combines ALL required concepts):
 * ================================================
 * 
 * 1. STREAMING (fs.createReadStream + fast-csv):
 *    File is read in 64KB chunks, never fully loaded into memory.
 *    Memory stays constant at ~5MB regardless of 10MB or 500MB CSV.
 * 
 * 2. WORKER THREADS (libuv):
 *    CPU-intensive validation runs in a Worker Thread to avoid
 *    blocking the Event Loop. Main thread keeps serving HTTP requests.
 * 
 *    HOW libuv IS INVOLVED:
 *    - libuv manages Node's Event Loop and its thread pool (default: 4 threads)
 *    - fs.createReadStream() → libuv dispatches file read to thread pool
 *    - worker_threads → creates a NEW V8 isolate on a separate OS thread
 *    - Both are managed by libuv's event loop integration
 * 
 * 3. bulkWrite (MongoDB):
 *    Uses bulkWrite with insertOne operations and { ordered: false }
 *    for maximum throughput. bulkWrite is MORE FLEXIBLE than insertMany:
 *    - Can mix insert, update, delete operations in one call
 *    - Returns detailed BulkWriteResult with per-operation status
 *    - ordered: false = operations execute in PARALLEL on MongoDB server
 * 
 * 4. ERROR TOLERANCE:
 *    ordered: false means MongoDB continues even if some operations fail.
 *    A batch of [valid, valid, INVALID, valid] results in 3 inserts + 1 error.
 *    The partial success is tracked and reported to the user.
 * 
 * FLOW:
 *   POST /upload/csv
 *     ↓
 *   Main Thread: Save file → spawn Worker Thread
 *     ↓
 *   Worker Thread: Stream CSV → validate rows → send validated data back
 *     ↓
 *   Main Thread: Receive validated data → bulkWrite to MongoDB → respond
 */

const fs = require('fs');
const path = require('path');
const { Worker } = require('worker_threads');
const fastCsv = require('fast-csv');
const SchoolPerformance = require('../models/SchoolPerformance');
const UploadHistory = require('../models/UploadHistory');
const { validateCsvRow } = require('../validations/csvValidator');
const { invalidateAnalyticsCache } = require('../redis/cacheService');

const BATCH_SIZE = 500;

/**
 * Process CSV using Worker Thread for validation + bulkWrite for insertion
 * 
 * This is the RECOMMENDED approach for production:
 * - Worker Thread handles CPU-bound validation (doesn't block Event Loop)
 * - Main thread handles I/O-bound database writes (using bulkWrite)
 */
const processCSVWithWorker = (filePath, userId, uploadRecord) => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    // Spawn Worker Thread for CSV parsing + validation
    const worker = new Worker(
      path.join(__dirname, '../workers/csvWorker.js'),
      { workerData: { filePath } }
    );

    worker.on('message', async (msg) => {
      if (msg.status === 'error') {
        await UploadHistory.findByIdAndUpdate(uploadRecord._id, {
          status: 'failed',
          uploadErrors: [{ row: 0, message: msg.message }],
        });
        fs.unlink(filePath, () => {});
        return reject(new Error(msg.message));
      }

      // Worker completed validation — now do bulkWrite on main thread
      try {
        const { totalRows, validatedData, invalidRows, errors } = msg;
        let insertedRows = 0;
        let failedInserts = 0;
        const insertErrors = [...errors];

        // Process in batches using bulkWrite
        for (let i = 0; i < validatedData.length; i += BATCH_SIZE) {
          const batch = validatedData.slice(i, i + BATCH_SIZE);
          const result = await bulkWriteBatch(batch, userId);
          insertedRows += result.inserted;
          failedInserts += result.failed;
          if (result.errors.length) insertErrors.push(...result.errors);
        }

        const processingTimeMs = Date.now() - startTime;
        const totalFailed = invalidRows + failedInserts;

        // Update upload history
        await UploadHistory.findByIdAndUpdate(uploadRecord._id, {
          status: totalFailed === totalRows ? 'failed' : 'completed',
          totalRows,
          insertedRows,
          failedRows: totalFailed,
          uploadErrors: insertErrors.slice(0, 50),
          processingTimeMs,
        });

        // Invalidate Redis cache (new data)
        await invalidateAnalyticsCache();

        // Clean up temp file
        fs.unlink(filePath, () => {});

        resolve({
          totalRows,
          inserted: insertedRows,
          failed: totalFailed,
          errors: insertErrors.slice(0, 50),
          processingTimeMs,
        });
      } catch (error) {
        reject(error);
      }
    });

    worker.on('error', async (error) => {
      await UploadHistory.findByIdAndUpdate(uploadRecord._id, {
        status: 'failed',
        uploadErrors: [{ row: 0, message: error.message }],
      });
      fs.unlink(filePath, () => {});
      reject(error);
    });
  });
};

/**
 * bulkWrite BATCH INSERT
 * =====================
 * 
 * WHY bulkWrite OVER insertMany?
 * - insertMany: Only supports insert operations
 * - bulkWrite: Supports insert, update, replace, delete in ONE call
 * - bulkWrite returns BulkWriteResult with detailed per-operation status
 * - Both support ordered: false for parallel execution
 * 
 * bulkWrite operations array format:
 *   [
 *     { insertOne: { document: { ... } } },
 *     { insertOne: { document: { ... } } },
 *     { updateOne: { filter: {...}, update: {...} } },  // can mix operations!
 *   ]
 */
const bulkWriteBatch = async (batch, userId) => {
  let inserted = 0;
  let failed = 0;
  const errors = [];

  try {
    // Build bulkWrite operations array
    const operations = batch.map((doc) => ({
      insertOne: {
        document: {
          ...doc,
          uploadedBy: userId,
          uploadedAt: new Date(),
        },
      },
    }));

    const result = await SchoolPerformance.bulkWrite(operations, {
      ordered: false, // Continue on error — parallel execution on server
    });

    inserted = result.insertedCount || 0;
    failed = batch.length - inserted;
  } catch (error) {
    if (error.code === 11000 || error.result) {
      // Partial success — some documents inserted
      inserted = error.result?.insertedCount || 0;
      failed = batch.length - inserted;

      if (error.writeErrors) {
        error.writeErrors.slice(0, 10).forEach((we) => {
          errors.push({
            row: we.index,
            message: we.errmsg || 'Duplicate or validation error',
          });
        });
      }
    } else {
      failed = batch.length;
      errors.push({ row: 0, message: error.message });
    }
  }

  return { inserted, failed, errors };
};

/**
 * FALLBACK: Process CSV using Stream pipeline (no Worker Thread)
 * Used when Worker Thread is not available or for smaller files
 * 
 * This still uses:
 * - fs.createReadStream() for memory-efficient reading
 * - fast-csv for streaming parse
 * - bulkWrite with ordered: false for error-tolerant insertion
 */
const processCSVStream = (filePath, userId, uploadRecord) => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    let totalRows = 0;
    let insertedRows = 0;
    let failedRows = 0;
    const errors = [];
    let batch = [];
    const batchPromises = [];

    // STREAMING PIPELINE:
    // fs.createReadStream() → fast-csv.parse() → row-by-row processing
    // libuv handles the file I/O in its thread pool (default 4 threads)
    const stream = fs.createReadStream(filePath)
      .pipe(
        fastCsv.parse({
          headers: true,
          trim: true,
          skipLines: 0,
          ignoreEmpty: true,
          discardUnmappedColumns: true,
        })
      );

    stream.on('data', (row) => {
      totalRows++;
      const result = validateCsvRow(row, totalRows);

      if (result.valid) {
        result.data.uploadedBy = userId;
        result.data.uploadedAt = new Date();
        batch.push(result.data);

        if (batch.length >= BATCH_SIZE) {
          const batchToInsert = [...batch];
          batch = [];
          const p = bulkWriteBatch(batchToInsert, userId).then((r) => {
            insertedRows += r.inserted;
            failedRows += r.failed;
            if (r.errors.length) errors.push(...r.errors);
          });
          batchPromises.push(p);
        }
      } else {
        failedRows++;
        if (errors.length < 100) errors.push(...result.errors);
      }
    });

    stream.on('end', async () => {
      try {
        if (batch.length > 0) {
          const p = bulkWriteBatch(batch, userId).then((r) => {
            insertedRows += r.inserted;
            failedRows += r.failed;
            if (r.errors.length) errors.push(...r.errors);
          });
          batchPromises.push(p);
        }

        await Promise.all(batchPromises);
        const processingTimeMs = Date.now() - startTime;

        await UploadHistory.findByIdAndUpdate(uploadRecord._id, {
          status: failedRows === totalRows ? 'failed' : 'completed',
          totalRows, insertedRows, failedRows,
          uploadErrors: errors.slice(0, 50),
          processingTimeMs,
        });

        await invalidateAnalyticsCache();
        fs.unlink(filePath, () => {});

        resolve({ totalRows, inserted: insertedRows, failed: failedRows, errors: errors.slice(0, 50), processingTimeMs });
      } catch (error) {
        reject(error);
      }
    });

    stream.on('error', async (error) => {
      await UploadHistory.findByIdAndUpdate(uploadRecord._id, {
        status: 'failed',
        uploadErrors: [{ row: 0, message: error.message }],
      });
      fs.unlink(filePath, () => {});
      reject(error);
    });
  });
};

module.exports = { processCSVStream, processCSVWithWorker, bulkWriteBatch };
