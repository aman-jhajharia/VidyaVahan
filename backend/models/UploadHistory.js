/**
 * ============================================================
 * VidyaVahan — Upload History Model
 * ============================================================
 * Tracks every CSV upload for audit trail and history display.
 */

const mongoose = require('mongoose');

const uploadHistorySchema = new mongoose.Schema(
  {
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number, // in bytes
      default: 0,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['processing', 'completed', 'failed'],
      default: 'processing',
    },
    totalRows: {
      type: Number,
      default: 0,
    },
    insertedRows: {
      type: Number,
      default: 0,
    },
    failedRows: {
      type: Number,
      default: 0,
    },
    uploadErrors: [
      {
        row: Number,
        message: String,
      },
    ],
    processingTimeMs: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

uploadHistorySchema.index({ uploadedBy: 1, createdAt: -1 });

const UploadHistory = mongoose.model('UploadHistory', uploadHistorySchema);

module.exports = UploadHistory;
