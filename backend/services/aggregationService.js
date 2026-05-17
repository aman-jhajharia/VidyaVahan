/**
 * ============================================================
 * VidyaVahan — MongoDB Aggregation Service
 * ============================================================
 * 
 * Contains ALL 5 mandatory aggregation pipelines + $facet analysis.
 * Each pipeline is optimized with proper $match stages FIRST
 * to leverage indexes before grouping/sorting.
 * 
 * AGGREGATION PIPELINE OPTIMIZATION TIPS:
 * 1. Always put $match FIRST → uses indexes, reduces documents early
 * 2. Use $project to drop unnecessary fields before $group
 * 3. $facet runs multiple pipelines in ONE query → reduces round trips
 * 4. Use $bucket for range-based grouping (more efficient than $switch)
 */

const SchoolPerformance = require('../models/SchoolPerformance');
const { cacheAside } = require('../redis/cacheService');

/**
 * Build a $match stage from query filters + ROLE-BASED DATA SCOPING
 * 
 * ROLE-BASED ACCESS CONTROL:
 * - admin: sees ALL data across all districts and blocks
 * - district_officer: sees ONLY data from their assigned district
 * - block_officer: sees ONLY data from their assigned district + block
 * 
 * The user's role-based scope is MANDATORY and cannot be overridden
 * by query params. Query params only further narrow within the allowed scope.
 */
const buildMatchStage = (filters, user = null) => {
  const match = {};

  // ===== ROLE-BASED SCOPING (mandatory, cannot be overridden) =====
  if (user && user.role === 'block_officer') {
    // Block officers ONLY see their assigned district + block
    if (user.district) match.district = user.district;
    if (user.block) match.block = user.block;
  } else if (user && user.role === 'district_officer') {
    // District officers ONLY see their assigned district
    if (user.district) match.district = user.district;
    // Allow block filter within their district
    if (filters.block) match.block = filters.block;
  }
  // admin: no scoping — sees everything

  // ===== USER-SELECTED FILTERS (only within allowed scope) =====
  // For admin, all filters are allowed. For officers, district/block
  // are already set above and won't be overridden.
  if (!match.district && filters.district) match.district = filters.district;
  if (!match.block && filters.block) match.block = filters.block;
  if (filters.grade) match.grade = filters.grade;
  if (filters.gender) match.gender = filters.gender;
  if (filters.schoolType) match.schoolType = filters.schoolType;
  if (filters.year) match.year = parseInt(filters.year);

  return Object.keys(match).length > 0 ? { $match: match } : null;
};

// ============================================================
// A. DISTRICT ROLLUP AGGREGATION
// ============================================================
/**
 * Aggregates data at the district level:
 * - Total students across all schools
 * - Average attendance (student + teacher)
 * - Average pass percentage
 * - Total dropout count
 * 
 * Pipeline: $match → $group → $sort
 * 
 * Index used: { district: 1, block: 1, year: 1 }
 * Verify with: .explain("executionStats") → look for "IXSCAN"
 */
const getDistrictRollup = async (filters = {}, user = null) => {
  return cacheAside('district-rollup', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];

    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    pipeline.push(
      {
        $group: {
          _id: '$district',
          totalStudents: { $sum: '$totalStudents' },
          totalEnrolled: { $sum: '$enrolledStudents' },
          totalDropouts: { $sum: '$dropoutCount' },
          avgPassPercentage: { $avg: '$passPercentage' },
          avgStudentAttendance: { $avg: '$studentAttendance' },
          avgTeacherAttendance: { $avg: '$teacherAttendance' },
          totalSchools: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          district: '$_id',
          totalStudents: 1,
          totalEnrolled: 1,
          totalDropouts: 1,
          avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
          avgStudentAttendance: { $round: ['$avgStudentAttendance', 2] },
          avgTeacherAttendance: { $round: ['$avgTeacherAttendance', 2] },
          totalSchools: 1,
        },
      },
      { $sort: { district: 1 } }
    );

    return SchoolPerformance.aggregate(pipeline);
  });
};

// ============================================================
// B. GENDER ANALYSIS AGGREGATION
// ============================================================
/**
 * Compares Boys vs Girls vs Co-Ed:
 * - Enrollment numbers
 * - Pass percentage comparison
 * - Attendance comparison
 * - Dropout comparison
 */
const getGenderAnalysis = async (filters = {}, user = null) => {
  return cacheAside('gender-analysis', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];

    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    pipeline.push(
      {
        $group: {
          _id: '$gender',
          totalStudents: { $sum: '$totalStudents' },
          totalEnrolled: { $sum: '$enrolledStudents' },
          totalDropouts: { $sum: '$dropoutCount' },
          avgPassPercentage: { $avg: '$passPercentage' },
          avgAttendance: { $avg: '$studentAttendance' },
          schoolCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          gender: '$_id',
          totalStudents: 1,
          totalEnrolled: 1,
          totalDropouts: 1,
          avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
          avgAttendance: { $round: ['$avgAttendance', 2] },
          schoolCount: 1,
        },
      },
      { $sort: { gender: 1 } }
    );

    return SchoolPerformance.aggregate(pipeline);
  });
};

// ============================================================
// C. GRADE-WISE ANALYSIS AGGREGATION
// ============================================================
/**
 * Groups data by grade/class:
 * - Average marks (pass percentage as proxy)
 * - Attendance trends per grade
 * - Enrollment and dropout per grade
 */
const getGradeAnalysis = async (filters = {}, user = null) => {
  return cacheAside('grade-analysis', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];

    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    pipeline.push(
      {
        $group: {
          _id: '$grade',
          totalStudents: { $sum: '$totalStudents' },
          totalEnrolled: { $sum: '$enrolledStudents' },
          totalDropouts: { $sum: '$dropoutCount' },
          avgPassPercentage: { $avg: '$passPercentage' },
          avgStudentAttendance: { $avg: '$studentAttendance' },
          avgTeacherAttendance: { $avg: '$teacherAttendance' },
          schoolCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          grade: '$_id',
          totalStudents: 1,
          totalEnrolled: 1,
          totalDropouts: 1,
          avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
          avgStudentAttendance: { $round: ['$avgStudentAttendance', 2] },
          avgTeacherAttendance: { $round: ['$avgTeacherAttendance', 2] },
          schoolCount: 1,
        },
      },
      { $sort: { grade: 1 } }
    );

    return SchoolPerformance.aggregate(pipeline);
  });
};

// ============================================================
// D. DROPOUT BUCKET ANALYSIS
// ============================================================
/**
 * Uses MongoDB $bucket to group schools by dropout ranges.
 * 
 * $bucket EXPLAINED:
 * Instead of doing: if (dropout < 5) group = "Low" ...
 * $bucket automatically groups documents into defined ranges:
 * 
 * boundaries: [0, 5, 10, 20, 50, 100, Infinity]
 * Creates buckets: [0-5), [5-10), [10-20), [20-50), [50-100), [100+)
 * 
 * This is MORE EFFICIENT than $switch/$cond because MongoDB
 * optimizes $bucket internally with sorted data.
 */
const getDropoutBuckets = async (filters = {}, user = null) => {
  return cacheAside('dropout-buckets', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];

    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    pipeline.push(
      {
        $bucket: {
          groupBy: '$dropoutCount',
          boundaries: [0, 5, 10, 20, 50, 100, 500],
          default: '500+',
          output: {
            count: { $sum: 1 },
            schools: { $push: '$schoolName' },
            avgPassPercentage: { $avg: '$passPercentage' },
            avgAttendance: { $avg: '$studentAttendance' },
            totalDropouts: { $sum: '$dropoutCount' },
          },
        },
      },
      {
        $project: {
          _id: 0,
          bucketMin: '$_id',
          count: 1,
          avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
          avgAttendance: { $round: ['$avgAttendance', 2] },
          totalDropouts: 1,
          sampleSchools: { $slice: ['$schools', 5] },
        },
      }
    );

    return SchoolPerformance.aggregate(pipeline);
  });
};

// ============================================================
// E. BLOCK PERFORMANCE RANKING
// ============================================================
/**
 * Ranks blocks by composite performance metrics.
 * Sorts by: attendance → pass percentage → lowest dropout rate
 */
const getBlockRanking = async (filters = {}, user = null) => {
  return cacheAside('block-ranking', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];

    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    pipeline.push(
      {
        $group: {
          _id: { district: '$district', block: '$block' },
          totalStudents: { $sum: '$totalStudents' },
          totalDropouts: { $sum: '$dropoutCount' },
          avgPassPercentage: { $avg: '$passPercentage' },
          avgStudentAttendance: { $avg: '$studentAttendance' },
          avgTeacherAttendance: { $avg: '$teacherAttendance' },
          schoolCount: { $sum: 1 },
        },
      },
      {
        $addFields: {
          dropoutRate: {
            $cond: [
              { $eq: ['$totalStudents', 0] },
              0,
              { $round: [{ $multiply: [{ $divide: ['$totalDropouts', '$totalStudents'] }, 100] }, 2] },
            ],
          },
        },
      },
      {
        $project: {
          _id: 0,
          district: '$_id.district',
          block: '$_id.block',
          totalStudents: 1,
          totalDropouts: 1,
          avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
          avgStudentAttendance: { $round: ['$avgStudentAttendance', 2] },
          avgTeacherAttendance: { $round: ['$avgTeacherAttendance', 2] },
          dropoutRate: 1,
          schoolCount: 1,
        },
      },
      {
        $sort: {
          avgStudentAttendance: -1,
          avgPassPercentage: -1,
          dropoutRate: 1,
        },
      }
    );

    return SchoolPerformance.aggregate(pipeline);
  });
};

// ============================================================
// F. $FACET MULTI-DIMENSIONAL ANALYSIS
// ============================================================
/**
 * $FACET EXPLAINED:
 * ================
 * $facet runs MULTIPLE aggregation pipelines in a SINGLE query.
 * 
 * WITHOUT $facet (3 separate queries):
 *   const blocks = await Model.aggregate([...blockPipeline]);    // Round trip 1
 *   const grades = await Model.aggregate([...gradePipeline]);    // Round trip 2
 *   const genders = await Model.aggregate([...genderPipeline]);  // Round trip 3
 *   // Total: 3 database round trips, MongoDB scans data 3 times
 * 
 * WITH $facet (1 query):
 *   const result = await Model.aggregate([
 *     { $facet: {
 *         blockAnalytics: [...blockPipeline],
 *         gradeAnalytics: [...gradePipeline],
 *         genderAnalytics: [...genderPipeline]
 *     }}
 *   ]);
 *   // Total: 1 database round trip, MongoDB processes data once
 * 
 * PERFORMANCE BENEFIT:
 *   - Reduces network latency (1 round trip vs 3)
 *   - MongoDB can optimize shared data scanning
 *   - Atomic snapshot — all results from same data state
 */
const getFacetAnalysis = async (filters = {}, user = null) => {
  return cacheAside('facet-analysis', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];

    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    // ===== BENCHMARKING: $facet vs separate queries =====

    // --- Method 1: Single $facet query ---
    const facetStartTime = Date.now();

    pipeline.push({
      $facet: {
        // Sub-pipeline 1: Block Analytics
        blockAnalytics: [
          {
            $group: {
              _id: { district: '$district', block: '$block' },
              totalStudents: { $sum: '$totalStudents' },
              avgPassPercentage: { $avg: '$passPercentage' },
              avgAttendance: { $avg: '$studentAttendance' },
              totalDropouts: { $sum: '$dropoutCount' },
              schoolCount: { $sum: 1 },
            },
          },
          {
            $project: {
              _id: 0,
              district: '$_id.district',
              block: '$_id.block',
              totalStudents: 1,
              avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
              avgAttendance: { $round: ['$avgAttendance', 2] },
              totalDropouts: 1,
              schoolCount: 1,
            },
          },
          { $sort: { avgPassPercentage: -1 } },
        ],

        // Sub-pipeline 2: Grade Analytics
        gradeAnalytics: [
          {
            $group: {
              _id: '$grade',
              totalStudents: { $sum: '$totalStudents' },
              avgPassPercentage: { $avg: '$passPercentage' },
              avgAttendance: { $avg: '$studentAttendance' },
              totalDropouts: { $sum: '$dropoutCount' },
            },
          },
          {
            $project: {
              _id: 0,
              grade: '$_id',
              totalStudents: 1,
              avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
              avgAttendance: { $round: ['$avgAttendance', 2] },
              totalDropouts: 1,
            },
          },
          { $sort: { grade: 1 } },
        ],

        // Sub-pipeline 3: Gender Analytics
        genderAnalytics: [
          {
            $group: {
              _id: '$gender',
              totalStudents: { $sum: '$totalStudents' },
              avgPassPercentage: { $avg: '$passPercentage' },
              avgAttendance: { $avg: '$studentAttendance' },
              totalDropouts: { $sum: '$dropoutCount' },
            },
          },
          {
            $project: {
              _id: 0,
              gender: '$_id',
              totalStudents: 1,
              avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
              avgAttendance: { $round: ['$avgAttendance', 2] },
              totalDropouts: 1,
            },
          },
        ],
      },
    });

    const facetResult = await SchoolPerformance.aggregate(pipeline);
    const facetTime = Date.now() - facetStartTime;

    // --- Method 2: Three separate queries (for benchmarking only) ---
    const separateStartTime = Date.now();

    const matchFilter = matchStage ? matchStage.$match : {};

    const [blockSeparate, gradeSeparate, genderSeparate] = await Promise.all([
      SchoolPerformance.aggregate([
        ...(Object.keys(matchFilter).length ? [{ $match: matchFilter }] : []),
        { $group: { _id: { district: '$district', block: '$block' }, totalStudents: { $sum: '$totalStudents' }, avgPassPercentage: { $avg: '$passPercentage' } } },
      ]),
      SchoolPerformance.aggregate([
        ...(Object.keys(matchFilter).length ? [{ $match: matchFilter }] : []),
        { $group: { _id: '$grade', totalStudents: { $sum: '$totalStudents' }, avgPassPercentage: { $avg: '$passPercentage' } } },
      ]),
      SchoolPerformance.aggregate([
        ...(Object.keys(matchFilter).length ? [{ $match: matchFilter }] : []),
        { $group: { _id: '$gender', totalStudents: { $sum: '$totalStudents' }, avgPassPercentage: { $avg: '$passPercentage' } } },
      ]),
    ]);

    const separateTime = Date.now() - separateStartTime;

    return {
      ...facetResult[0],
      benchmark: {
        facetQueryTimeMs: facetTime,
        separateQueriesTimeMs: separateTime,
        improvement: separateTime > 0 ? `${(((separateTime - facetTime) / separateTime) * 100).toFixed(1)}% faster with $facet` : 'N/A',
        explanation: '$facet processes all sub-pipelines in a single database round trip, reducing network latency and allowing MongoDB to optimize shared data scanning.',
      },
    };
  });
};

/**
 * Get filter options (distinct values for dropdown menus)
 */
const getFilterOptions = async (user = null) => {
  // Build role-based scope for filter options too
  const scope = {};
  if (user && user.role === 'block_officer') {
    if (user.district) scope.district = user.district;
    if (user.block) scope.block = user.block;
  } else if (user && user.role === 'district_officer') {
    if (user.district) scope.district = user.district;
  }

  const [districts, blocks, grades, schoolTypes, years] = await Promise.all([
    SchoolPerformance.distinct('district', scope),
    SchoolPerformance.distinct('block', scope),
    SchoolPerformance.distinct('grade', scope),
    SchoolPerformance.distinct('schoolType', scope),
    SchoolPerformance.distinct('year', scope),
  ]);

  return {
    districts: districts.sort(),
    blocks: blocks.sort(),
    grades: grades.sort(),
    schoolTypes: schoolTypes.sort(),
    genders: ['Boys', 'Girls', 'Co-Ed'],
    years: years.sort((a, b) => b - a),
  };
};

/**
 * Get summary KPIs for dashboard
 */
const getDashboardSummary = async (filters = {}, user = null) => {
  return cacheAside('dashboard-summary', { ...filters, _role: user?.role, _uid: user?._id }, async () => {
    const pipeline = [];
    const matchStage = buildMatchStage(filters, user);
    if (matchStage) pipeline.push(matchStage);

    pipeline.push({
      $group: {
        _id: null,
        totalSchools: { $addToSet: { n: '$schoolName', b: '$block', d: '$district' } },
        totalStudents: { $sum: '$totalStudents' },
        totalEnrolled: { $sum: '$enrolledStudents' },
        totalDropouts: { $sum: '$dropoutCount' },
        avgPassPercentage: { $avg: '$passPercentage' },
        avgStudentAttendance: { $avg: '$studentAttendance' },
        avgTeacherAttendance: { $avg: '$teacherAttendance' },
        totalRecords: { $sum: 1 },
      },
    });

    pipeline.push({
      $project: {
        _id: 0,
        totalSchools: { $size: '$totalSchools' },
        totalStudents: 1,
        totalEnrolled: 1,
        totalDropouts: 1,
        avgPassPercentage: { $round: ['$avgPassPercentage', 2] },
        avgStudentAttendance: { $round: ['$avgStudentAttendance', 2] },
        avgTeacherAttendance: { $round: ['$avgTeacherAttendance', 2] },
        totalRecords: 1,
      },
    });

    const result = await SchoolPerformance.aggregate(pipeline);
    return result[0] || {
      totalSchools: 0, totalStudents: 0, totalEnrolled: 0,
      totalDropouts: 0, avgPassPercentage: 0, avgStudentAttendance: 0,
      avgTeacherAttendance: 0, totalRecords: 0,
    };
  });
};

module.exports = {
  getDistrictRollup,
  getGenderAnalysis,
  getGradeAnalysis,
  getDropoutBuckets,
  getBlockRanking,
  getFacetAnalysis,
  getFilterOptions,
  getDashboardSummary,
  buildMatchStage,
};
