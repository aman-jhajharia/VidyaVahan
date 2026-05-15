/**
 * VidyaVahan — useAnalytics Hook
 * 
 * useMemo OPTIMIZATION EXPLAINED:
 * ================================
 * 
 * ❌ WITHOUT useMemo (Bad):
 *   const filteredData = rawData.filter(d => d.district === selectedDistrict);
 *   // This runs on EVERY render, even if rawData and selectedDistrict haven't changed.
 *   // With 10,000+ data points and 60fps re-renders, this causes noticeable lag.
 * 
 * ✅ WITH useMemo (Good — what we implement):
 *   const filteredData = useMemo(() => {
 *     return rawData.filter(d => d.district === selectedDistrict);
 *   }, [rawData, selectedDistrict]);
 *   // Only recalculates when rawData OR selectedDistrict actually changes.
 *   // If user scrolls, hovers, or types elsewhere → zero recalculation.
 * 
 * REACT DEVTOOLS PROFILING:
 *   To verify this optimization:
 *   1. Open React DevTools → Profiler tab
 *   2. Click "Record" → interact with filters
 *   3. Check "Why did this render?" for chart components
 *   4. With useMemo: charts only re-render when filter values change
 *   5. Without useMemo: charts re-render on every parent state change
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { analyticsAPI } from '../services/api';

const useAnalytics = () => {
  // ============ RAW DATA (fetched ONCE from API) ============
  const [rawData, setRawData] = useState({
    summary: null,
    district: [],
    gender: [],
    grades: [],
    dropoutBuckets: [],
    blockRanking: [],
    facetAnalysis: null,
  });

  // ============ FILTER STATE ============
  const [filters, setFilters] = useState({
    district: '',
    block: '',
    grade: '',
    gender: '',
    schoolType: '',
    year: '',
  });

  // ============ FILTER OPTIONS (for dropdowns) ============
  const [filterOptions, setFilterOptions] = useState({
    districts: [],
    blocks: [],
    grades: [],
    schoolTypes: [],
    genders: [],
    years: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ============ FETCH ALL DATA ============
  const fetchAllData = useCallback(async (currentFilters = {}) => {
    setLoading(true);
    setError(null);

    try {
      // Clean empty filter values
      const cleanFilters = Object.fromEntries(
        Object.entries(currentFilters).filter(([, v]) => v !== '')
      );

      const [summary, district, gender, grades, dropoutBuckets, blockRanking, facetAnalysis, filterOpts] =
        await Promise.all([
          analyticsAPI.getSummary(cleanFilters),
          analyticsAPI.getDistrict(cleanFilters),
          analyticsAPI.getGender(cleanFilters),
          analyticsAPI.getGrades(cleanFilters),
          analyticsAPI.getDropoutBuckets(cleanFilters),
          analyticsAPI.getBlockRanking(cleanFilters),
          analyticsAPI.getFacetAnalysis(cleanFilters),
          analyticsAPI.getFilters(),
        ]);

      setRawData({
        summary: summary.data.data,
        district: district.data.data || [],
        gender: gender.data.data || [],
        grades: grades.data.data || [],
        dropoutBuckets: dropoutBuckets.data.data || [],
        blockRanking: blockRanking.data.data || [],
        facetAnalysis: facetAnalysis.data.data || null,
      });

      setFilterOptions(filterOpts.data.data || {});
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch analytics');
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => {
    fetchAllData(filters);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Refetch when filters change
  const applyFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    fetchAllData(newFilters);
  }, [fetchAllData]);

  const resetFilters = useCallback(() => {
    const empty = { district: '', block: '', grade: '', gender: '', schoolType: '', year: '' };
    setFilters(empty);
    fetchAllData(empty);
  }, [fetchAllData]);

  // ============================================================
  // useMemo DERIVED DATA
  // ============================================================
  // These computations ONLY run when their dependencies change.
  // Changing unrelated state (e.g., a modal opening) does NOT
  // trigger recalculation. This is the core performance optimization.

  /**
   * Bar chart data for district comparison
   * Dependency: rawData.district
   * Only recalculates when district rollup data changes
   */
  const districtChartData = useMemo(() => {
    if (!rawData.district.length) return [];
    return rawData.district.map((d) => ({
      name: d.district,
      students: d.totalStudents,
      passRate: d.avgPassPercentage,
      attendance: d.avgStudentAttendance,
      dropouts: d.totalDropouts,
    }));
  }, [rawData.district]);

  /**
   * Pie chart data for gender distribution
   * Dependency: rawData.gender
   */
  const genderChartData = useMemo(() => {
    if (!rawData.gender.length) return [];
    const COLORS = ['#6366f1', '#06b6d4', '#10b981'];
    return rawData.gender.map((g, i) => ({
      name: g.gender,
      value: g.totalStudents,
      passRate: g.avgPassPercentage,
      fill: COLORS[i % COLORS.length],
    }));
  }, [rawData.gender]);

  /**
   * Line chart data for grade trends
   * Dependency: rawData.grades
   */
  const gradeChartData = useMemo(() => {
    if (!rawData.grades.length) return [];
    return rawData.grades
      .sort((a, b) => {
        const numA = parseInt(a.grade) || 0;
        const numB = parseInt(b.grade) || 0;
        return numA - numB;
      })
      .map((g) => ({
        name: `Grade ${g.grade}`,
        passRate: g.avgPassPercentage,
        attendance: g.avgStudentAttendance,
        dropouts: g.totalDropouts,
        students: g.totalStudents,
      }));
  }, [rawData.grades]);

  /**
   * Area chart data for dropout buckets
   * Dependency: rawData.dropoutBuckets
   */
  const dropoutChartData = useMemo(() => {
    if (!rawData.dropoutBuckets.length) return [];
    return rawData.dropoutBuckets.map((b) => ({
      name: `${b.bucketMin}+`,
      schools: b.count,
      avgPassRate: b.avgPassPercentage,
      avgAttendance: b.avgAttendance,
      totalDropouts: b.totalDropouts,
    }));
  }, [rawData.dropoutBuckets]);

  /**
   * Block ranking table data
   * Dependency: rawData.blockRanking
   */
  const blockRankingData = useMemo(() => {
    if (!rawData.blockRanking.length) return [];
    return rawData.blockRanking.map((b, idx) => ({
      rank: idx + 1,
      ...b,
    }));
  }, [rawData.blockRanking]);

  return {
    // Raw data
    rawData,
    // Memoized chart data (the performance optimization)
    districtChartData,
    genderChartData,
    gradeChartData,
    dropoutChartData,
    blockRankingData,
    // Filters
    filters,
    filterOptions,
    applyFilters,
    resetFilters,
    // State
    loading,
    error,
    refetch: () => fetchAllData(filters),
  };
};

export default useAnalytics;
