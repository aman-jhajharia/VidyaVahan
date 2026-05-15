/**
 * ============================================================
 * VidyaVahan — Upload Controller
 * ============================================================
 * Handles CSV file upload and triggers streaming processing.
 */

const multer = require('multer');
const path = require('path');
const UploadHistory = require('../models/UploadHistory');
const { processCSVStream, processCSVWithWorker } = require('../services/csvService');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');

/**
 * MULTER CONFIGURATION
 * ====================
 * Multer handles multipart/form-data (file uploads).
 * We use DISK STORAGE (not memory storage) because:
 * - Memory storage loads entire file into RAM → bad for large CSVs
 * - Disk storage writes to temp file → streaming reads from disk
 * - This aligns with our memory-efficient streaming approach
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
});

/**
 * @route   POST /api/upload/csv
 * @desc    Upload and process a CSV file using streaming
 * @access  Private (block_officer, district_officer, admin)
 */
const uploadCSV = asyncHandler(async (req, res) => {
  if (!req.file) {
    return ApiResponse.error(res, {
      statusCode: 400,
      message: 'No CSV file provided. Please upload a .csv file.',
    });
  }

  // Create upload history record
  const uploadRecord = await UploadHistory.create({
    fileName: req.file.filename,
    originalName: req.file.originalname,
    fileSize: req.file.size,
    uploadedBy: req.user._id,
    status: 'processing',
  });

  try {
    // Process CSV using Worker Thread (libuv) + bulkWrite pipeline
    const result = await processCSVWithWorker(
      req.file.path,
      req.user._id,
      uploadRecord
    );

    return ApiResponse.success(res, {
      statusCode: 200,
      message: 'CSV processed successfully',
      data: {
        fileName: req.file.originalname,
        fileSize: `${(req.file.size / 1024).toFixed(2)} KB`,
        totalRows: result.totalRows,
        inserted: result.inserted,
        failed: result.failed,
        processingTimeMs: result.processingTimeMs,
        errors: result.errors,
      },
    });
  } catch (error) {
    return ApiResponse.error(res, {
      statusCode: 500,
      message: `CSV processing failed: ${error.message}`,
    });
  }
});

/**
 * @route   GET /api/upload/history
 * @desc    Get upload history for current user
 * @access  Private
 */
const getUploadHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const query = req.user.role === 'admin' ? {} : { uploadedBy: req.user._id };

  const [history, total] = await Promise.all([
    UploadHistory.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('uploadedBy', 'name email'),
    UploadHistory.countDocuments(query),
  ]);

  return ApiResponse.paginated(res, {
    data: history,
    page,
    limit,
    total,
    message: 'Upload history retrieved',
  });
});

module.exports = { upload, uploadCSV, getUploadHistory };
