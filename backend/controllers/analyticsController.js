/**
 * ============================================================
 * VidyaVahan — Analytics Controller
 * ============================================================
 * Handles all analytics API endpoints.
 * Each endpoint uses the aggregation service (which includes Redis caching).
 * 
 * ROLE-BASED DATA SCOPING:
 * req.user is passed to every aggregation function.
 * The aggregation service automatically scopes data based on:
 * - admin → sees all data
 * - district_officer → sees only their district's data
 * - block_officer → sees only their block's data
 */

const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const {
  getDistrictRollup,
  getGenderAnalysis,
  getGradeAnalysis,
  getDropoutBuckets,
  getBlockRanking,
  getFacetAnalysis,
  getFilterOptions,
  getDashboardSummary,
} = require('../services/aggregationService');

/**
 * Extract common filters from query params
 */
const extractFilters = (query) => ({
  district: query.district || '',
  block: query.block || '',
  grade: query.grade || '',
  gender: query.gender || '',
  schoolType: query.schoolType || '',
  year: query.year || '',
});

/**
 * @route   GET /api/analytics/summary
 * @desc    Get dashboard KPI summary
 * @access  Private
 */
const getSummary = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getDashboardSummary(filters, req.user);

  return ApiResponse.success(res, {
    message: 'Dashboard summary retrieved',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/district
 * @desc    District-level rollup analytics
 * @access  Private
 */
const districtAnalytics = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getDistrictRollup(filters, req.user);

  return ApiResponse.success(res, {
    message: 'District analytics retrieved',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/gender
 * @desc    Gender-based analysis
 * @access  Private
 */
const genderAnalytics = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getGenderAnalysis(filters, req.user);

  return ApiResponse.success(res, {
    message: 'Gender analytics retrieved',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/grades
 * @desc    Grade-wise analysis
 * @access  Private
 */
const gradeAnalytics = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getGradeAnalysis(filters, req.user);

  return ApiResponse.success(res, {
    message: 'Grade analytics retrieved',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/dropout-buckets
 * @desc    Dropout range bucket analysis using $bucket
 * @access  Private
 */
const dropoutBucketAnalytics = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getDropoutBuckets(filters, req.user);

  return ApiResponse.success(res, {
    message: 'Dropout bucket analysis retrieved',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/block-ranking
 * @desc    Block performance ranking
 * @access  Private
 */
const blockRankingAnalytics = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getBlockRanking(filters, req.user);

  return ApiResponse.success(res, {
    message: 'Block ranking retrieved',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/facet-analysis
 * @desc    Multi-dimensional $facet analysis with benchmarking
 * @access  Private
 */
const facetAnalytics = asyncHandler(async (req, res) => {
  const filters = extractFilters(req.query);
  const result = await getFacetAnalysis(filters, req.user);

  return ApiResponse.success(res, {
    message: 'Facet analysis retrieved (with benchmark comparison)',
    data: result.data,
    meta: { fromCache: result.fromCache },
  });
});

/**
 * @route   GET /api/analytics/filters
 * @desc    Get available filter options for dropdowns
 * @access  Private
 */
const filterOptions = asyncHandler(async (req, res) => {
  const data = await getFilterOptions(req.user);

  return ApiResponse.success(res, {
    message: 'Filter options retrieved',
    data,
  });
});

module.exports = {
  getSummary,
  districtAnalytics,
  genderAnalytics,
  gradeAnalytics,
  dropoutBucketAnalytics,
  blockRankingAnalytics,
  facetAnalytics,
  filterOptions,
};
