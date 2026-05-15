/**
 * ============================================================
 * VidyaVahan — CSV Worker Thread
 * ============================================================
 * 
 * WORKER THREADS (libuv) EXPLAINED:
 * ==================================
 * Node.js runs JavaScript on a SINGLE THREAD (the Event Loop).
 * 
 * The Event Loop is managed by libuv — a C library that handles:
 *   - File I/O (fs.readFile → libuv thread pool)
 *   - DNS lookups
 *   - Timers
 *   - TCP/UDP sockets
 * 
 * PROBLEM: CPU-intensive tasks (CSV validation, data transformation)
 * BLOCK the Event Loop, freezing all other requests.
 * 
 * SOLUTION: worker_threads
 *   - Spawns a SEPARATE V8 instance on a new OS thread
 *   - Main thread stays free to handle HTTP requests
 *   - Worker communicates results via message passing
 * 
 * ARCHITECTURE:
 *   Main Thread (Express)     Worker Thread
 *   ──────────────────────    ──────────────
 *   POST /upload/csv  ──────►  Parse CSV
 *   (continues serving        Validate rows
 *    other requests)          Batch insert
 *        ◄──────────────────  { status, results }
 * 
 * When to use Worker Threads vs Streams:
 *   - Streams: For I/O-bound work (reading files) → we use this for CSV reading
 *   - Workers: For CPU-bound work (heavy validation/transformation) → we use this
 *   - Best practice: Combine BOTH (stream in worker) → that's what we do here
 */

const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const fastCsv = require('fast-csv');

/**
 * CSV Validation Rules (CPU-intensive work moved to worker thread)
 * This keeps the main Event Loop free while validation runs
 */
const validateRow = (row, rowNum) => {
  const errors = [];
  const data = {};

  // Required fields
  const requiredFields = [
    'schoolName', 'district', 'block', 'schoolType',
    'grade', 'gender', 'totalStudents', 'enrolledStudents',
    'dropoutCount', 'passPercentage', 'teacherAttendance',
    'studentAttendance', 'year',
  ];

  for (const field of requiredFields) {
    if (!row[field] || row[field].toString().trim() === '') {
      errors.push({ row: rowNum, message: `Missing required field: ${field}` });
    }
  }

  if (errors.length > 0) return { valid: false, errors };

  // Type coercion + validation
  data.schoolName = row.schoolName.trim();
  data.district = row.district.trim();
  data.block = row.block.trim();
  data.schoolType = row.schoolType.trim();
  data.grade = row.grade.toString().trim();
  data.gender = row.gender.trim();

  const numFields = {
    totalStudents: parseFloat(row.totalStudents),
    enrolledStudents: parseFloat(row.enrolledStudents),
    dropoutCount: parseFloat(row.dropoutCount),
    passPercentage: parseFloat(row.passPercentage),
    teacherAttendance: parseFloat(row.teacherAttendance),
    studentAttendance: parseFloat(row.studentAttendance),
    year: parseInt(row.year),
  };

  for (const [key, val] of Object.entries(numFields)) {
    if (isNaN(val)) {
      errors.push({ row: rowNum, message: `Invalid number for ${key}: ${row[key]}` });
    } else {
      data[key] = val;
    }
  }

  if (errors.length > 0) return { valid: false, errors };

  // Enum validation
  if (!['Government', 'Private', 'Aided', 'Central'].includes(data.schoolType)) {
    errors.push({ row: rowNum, message: `Invalid schoolType: ${data.schoolType}` });
  }
  if (!['Boys', 'Girls', 'Co-Ed'].includes(data.gender)) {
    errors.push({ row: rowNum, message: `Invalid gender: ${data.gender}` });
  }

  return errors.length > 0 ? { valid: false, errors } : { valid: true, data };
};

/**
 * Worker Thread Main Logic
 * Receives filePath from parent, processes CSV, sends results back
 */
const processInWorker = () => {
  const { filePath } = workerData;
  let totalRows = 0;
  let validRows = 0;
  let invalidRows = 0;
  const validatedData = [];
  const errors = [];

  const stream = fs.createReadStream(filePath)
    .pipe(fastCsv.parse({
      headers: true,
      trim: true,
      ignoreEmpty: true,
      discardUnmappedColumns: true,
    }));

  stream.on('data', (row) => {
    totalRows++;
    const result = validateRow(row, totalRows);
    if (result.valid) {
      validRows++;
      validatedData.push(result.data);
    } else {
      invalidRows++;
      if (errors.length < 50) errors.push(...result.errors);
    }
  });

  stream.on('end', () => {
    // Send validated data back to main thread via message passing
    parentPort.postMessage({
      status: 'complete',
      totalRows,
      validRows,
      invalidRows,
      validatedData,
      errors,
    });
  });

  stream.on('error', (err) => {
    parentPort.postMessage({
      status: 'error',
      message: err.message,
    });
  });
};

// Only run if this file is executed as a Worker Thread
if (parentPort) {
  processInWorker();
}

module.exports = { validateRow };
