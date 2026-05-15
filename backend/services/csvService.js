/**
 * ============================================================
 * VidyaVahan — CSV Streaming Service
 * ============================================================
 * 
 * STREAMING vs LOADING INTO MEMORY:
 * ================================
 * ❌ BAD: fs.readFileSync('large.csv') → loads 500MB into RAM
 * ✅ GOOD: fs.createReadStream() → reads 64KB chunks → constant ~5MB RAM
 * 
 * BATCH STRATEGY:
 * - Accumulate 500 rows → insertMany({ ordered: false }) → clear batch
 * - ordered: false means valid rows still insert even if some rows fail
 */

const fs = require('fs');
const fastCsv = require('fast-csv');
const SchoolPerformance = require('../models/SchoolPerformance');
const UploadHistory = require('../models/UploadHistory');
const { validateCsvRow } = require('../validations/csvValidator');
const { invalidateAnalyticsCache } = require('../redis/cacheService');

const BATCH_SIZE = 500;

/**
 * Process CSV using Node.js streaming pipeline
 * Memory usage stays constant (~5MB) regardless of file size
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
          const p = insertBatch(batchToInsert).then((r) => {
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
        // Insert remaining rows in last partial batch
        if (batch.length > 0) {
          const p = insertBatch(batch).then((r) => {
            insertedRows += r.inserted;
            failedRows += r.failed;
            if (r.errors.length) errors.push(...r.errors);
          });
          batchPromises.push(p);
        }

        await Promise.all(batchPromises);
        const processingTimeMs = Date.now() - startTime;

        // Update upload history
        await UploadHistory.findByIdAndUpdate(uploadRecord._id, {
          status: failedRows === totalRows ? 'failed' : 'completed',
          totalRows, insertedRows, failedRows,
          uploadErrors: errors.slice(0, 50),
          processingTimeMs,
        });

        // Invalidate Redis cache (new data added)
        await invalidateAnalyticsCache();

        // Clean up temp file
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

/**
 * Insert batch with ordered: false (error-tolerant)
 * 
 * With ordered: false:
 *   [valid, valid, INVALID, valid, valid]
 *     ✅     ✅      ❌      ✅     ✅
 *   All valid rows still get inserted. Only invalid rows fail.
 */
const insertBatch = async (batch) => {
  let inserted = 0;
  let failed = 0;
  const errors = [];

  try {
    const result = await SchoolPerformance.insertMany(batch, {
      ordered: false,
      rawResult: true,
    });
    inserted = result.insertedCount || batch.length;
  } catch (error) {
    if (error.code === 11000 || error.writeErrors) {
      // Partial success — some rows inserted, some duplicates
      if (error.result) {
        inserted = error.result.insertedCount || 0;
      } else if (error.insertedDocs) {
        inserted = error.insertedDocs.length;
      }
      failed = batch.length - inserted;

      if (error.writeErrors) {
        error.writeErrors.slice(0, 10).forEach((we) => {
          errors.push({ row: we.index, message: we.errmsg || 'Duplicate or validation error' });
        });
      }
    } else {
      failed = batch.length;
      errors.push({ row: 0, message: error.message });
    }
  }

  return { inserted, failed, errors };
};

module.exports = { processCSVStream };
