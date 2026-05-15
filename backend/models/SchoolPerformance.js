/**
 * ============================================================
 * VidyaVahan — SchoolPerformance Model
 * ============================================================
 * 
 * This is the CORE data model for the entire application.
 * Each document represents performance metrics for ONE school
 * in a specific grade, gender, and year combination.
 * 
 * INDEXING STRATEGY:
 * - Compound index on (district, block, year) → covers most filter queries
 * - Index on (grade) → grade-wise analysis
 * - Index on (gender) → gender analysis
 * - Index on (schoolType) → school type filtering
 * - These indexes dramatically speed up $match stages in aggregation pipelines
 * 
 * WHY THESE INDEXES?
 * Without indexes, MongoDB performs COLLSCAN (full collection scan).
 * With indexes, it performs IXSCAN (index scan) → orders of magnitude faster.
 * Run: db.schoolperformances.find({district:"X"}).explain("executionStats")
 * to verify index usage.
 */

const mongoose = require('mongoose');

const schoolPerformanceSchema = new mongoose.Schema(
  {
    schoolName: {
      type: String,
      required: [true, 'School name is required'],
      trim: true,
      maxlength: [200, 'School name cannot exceed 200 characters'],
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
      index: true, // Single field index for district-only queries
    },
    block: {
      type: String,
      required: [true, 'Block is required'],
      trim: true,
    },
    schoolType: {
      type: String,
      required: [true, 'School type is required'],
      enum: {
        values: ['Government', 'Private', 'Aided', 'Central'],
        message: '{VALUE} is not a valid school type',
      },
    },
    grade: {
      type: String,
      required: [true, 'Grade is required'],
      trim: true,
      // e.g., "1", "2", ..., "12" or "Class 1", etc.
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: ['Boys', 'Girls', 'Co-Ed'],
        message: '{VALUE} is not a valid gender value',
      },
    },
    totalStudents: {
      type: Number,
      required: [true, 'Total students is required'],
      min: [0, 'Total students cannot be negative'],
    },
    enrolledStudents: {
      type: Number,
      required: [true, 'Enrolled students is required'],
      min: [0, 'Enrolled students cannot be negative'],
    },
    dropoutCount: {
      type: Number,
      required: [true, 'Dropout count is required'],
      min: [0, 'Dropout count cannot be negative'],
    },
    passPercentage: {
      type: Number,
      required: [true, 'Pass percentage is required'],
      min: [0, 'Pass percentage cannot be negative'],
      max: [100, 'Pass percentage cannot exceed 100'],
    },
    teacherAttendance: {
      type: Number,
      required: [true, 'Teacher attendance is required'],
      min: [0, 'Teacher attendance cannot be negative'],
      max: [100, 'Teacher attendance cannot exceed 100'],
    },
    studentAttendance: {
      type: Number,
      required: [true, 'Student attendance is required'],
      min: [0, 'Student attendance cannot be negative'],
      max: [100, 'Student attendance cannot exceed 100'],
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2000, 'Year must be 2000 or later'],
      max: [2030, 'Year must be 2030 or earlier'],
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
    // Optimize for read-heavy workload
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/**
 * COMPOUND INDEXES
 * ================
 * Compound indexes support queries that match on PREFIX subsets.
 * Index on (district, block, year) supports:
 *   - { district }
 *   - { district, block }
 *   - { district, block, year }
 * 
 * This covers 90% of our aggregation $match stages.
 */
schoolPerformanceSchema.index({ district: 1, block: 1, year: 1 });
schoolPerformanceSchema.index({ grade: 1 });
schoolPerformanceSchema.index({ gender: 1 });
schoolPerformanceSchema.index({ schoolType: 1 });
schoolPerformanceSchema.index({ year: 1 });

// Compound index for duplicate detection during CSV upload
schoolPerformanceSchema.index(
  { schoolName: 1, district: 1, block: 1, grade: 1, gender: 1, year: 1 },
  { unique: true, name: 'unique_school_record' }
);

const SchoolPerformance = mongoose.model('SchoolPerformance', schoolPerformanceSchema);

module.exports = SchoolPerformance;
