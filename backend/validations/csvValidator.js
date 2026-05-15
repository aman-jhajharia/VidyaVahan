/**
 * ============================================================
 * VidyaVahan — CSV Row Validation
 * ============================================================
 * Validates each row during streaming CSV parse.
 * Returns { valid, data, errors } for each row.
 * 
 * This runs inside the fast-csv stream pipeline,
 * so it must be FAST and SYNCHRONOUS (no async operations).
 */

const VALID_SCHOOL_TYPES = ['Government', 'Private', 'Aided', 'Central'];
const VALID_GENDERS = ['Boys', 'Girls', 'Co-Ed'];

/**
 * Validate a single CSV row
 * @param {Object} row - Parsed CSV row object
 * @param {Number} rowNumber - Row number for error reporting
 * @returns {{ valid: boolean, data: Object|null, errors: string[] }}
 */
const validateCsvRow = (row, rowNumber) => {
  const errors = [];

  // Required field checks
  const requiredFields = [
    'schoolName', 'district', 'block', 'schoolType', 'grade',
    'gender', 'totalStudents', 'enrolledStudents', 'dropoutCount',
    'passPercentage', 'teacherAttendance', 'studentAttendance', 'year',
  ];

  for (const field of requiredFields) {
    if (!row[field] && row[field] !== 0) {
      errors.push(`Row ${rowNumber}: Missing required field '${field}'`);
    }
  }

  if (errors.length > 0) return { valid: false, data: null, errors };

  // Type coercion and validation
  const data = {
    schoolName: String(row.schoolName).trim(),
    district: String(row.district).trim(),
    block: String(row.block).trim(),
    schoolType: String(row.schoolType).trim(),
    grade: String(row.grade).trim(),
    gender: String(row.gender).trim(),
    totalStudents: parseInt(row.totalStudents, 10),
    enrolledStudents: parseInt(row.enrolledStudents, 10),
    dropoutCount: parseInt(row.dropoutCount, 10),
    passPercentage: parseFloat(row.passPercentage),
    teacherAttendance: parseFloat(row.teacherAttendance),
    studentAttendance: parseFloat(row.studentAttendance),
    year: parseInt(row.year, 10),
  };

  // Validate school type
  if (!VALID_SCHOOL_TYPES.includes(data.schoolType)) {
    errors.push(`Row ${rowNumber}: Invalid schoolType '${data.schoolType}'. Must be one of: ${VALID_SCHOOL_TYPES.join(', ')}`);
  }

  // Validate gender
  if (!VALID_GENDERS.includes(data.gender)) {
    errors.push(`Row ${rowNumber}: Invalid gender '${data.gender}'. Must be one of: ${VALID_GENDERS.join(', ')}`);
  }

  // Validate numeric fields
  if (isNaN(data.totalStudents) || data.totalStudents < 0) {
    errors.push(`Row ${rowNumber}: totalStudents must be a non-negative number`);
  }
  if (isNaN(data.enrolledStudents) || data.enrolledStudents < 0) {
    errors.push(`Row ${rowNumber}: enrolledStudents must be a non-negative number`);
  }
  if (isNaN(data.dropoutCount) || data.dropoutCount < 0) {
    errors.push(`Row ${rowNumber}: dropoutCount must be a non-negative number`);
  }
  if (isNaN(data.passPercentage) || data.passPercentage < 0 || data.passPercentage > 100) {
    errors.push(`Row ${rowNumber}: passPercentage must be between 0 and 100`);
  }
  if (isNaN(data.teacherAttendance) || data.teacherAttendance < 0 || data.teacherAttendance > 100) {
    errors.push(`Row ${rowNumber}: teacherAttendance must be between 0 and 100`);
  }
  if (isNaN(data.studentAttendance) || data.studentAttendance < 0 || data.studentAttendance > 100) {
    errors.push(`Row ${rowNumber}: studentAttendance must be between 0 and 100`);
  }
  if (isNaN(data.year) || data.year < 2000 || data.year > 2030) {
    errors.push(`Row ${rowNumber}: year must be between 2000 and 2030`);
  }

  // Logical validation
  if (data.enrolledStudents > data.totalStudents) {
    errors.push(`Row ${rowNumber}: enrolledStudents cannot exceed totalStudents`);
  }
  if (data.dropoutCount > data.totalStudents) {
    errors.push(`Row ${rowNumber}: dropoutCount cannot exceed totalStudents`);
  }

  return {
    valid: errors.length === 0,
    data: errors.length === 0 ? data : null,
    errors,
  };
};

module.exports = { validateCsvRow };
