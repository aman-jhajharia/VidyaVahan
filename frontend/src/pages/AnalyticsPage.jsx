/**
 * VidyaVahan — Analytics Page
 * Detailed analytics view with all chart types
 */
import useAnalytics from '../hooks/useAnalytics';
import FilterPanel from '../components/FilterPanel';
import DistrictBarChart from '../charts/DistrictBarChart';
import GenderPieChart from '../charts/GenderPieChart';
import GradeLineChart from '../charts/GradeLineChart';
import DropoutAreaChart from '../charts/DropoutAreaChart';
import { SkeletonChart } from '../components/Skeletons';

const AnalyticsPage = () => {
  const {
    districtChartData, genderChartData, gradeChartData, dropoutChartData,
    filters, filterOptions, applyFilters, resetFilters, loading,
  } = useAnalytics();

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
          <span className="gradient-text">Detailed Analytics</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          In-depth performance analysis across all dimensions
        </p>
      </div>

      <FilterPanel filters={filters} filterOptions={filterOptions} onApply={applyFilters} onReset={resetFilters} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.5rem' }}>
        {loading ? (
          <>
            <SkeletonChart /><SkeletonChart /><SkeletonChart /><SkeletonChart />
          </>
        ) : (
          <>
            <DistrictBarChart data={districtChartData} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
              <GenderPieChart data={genderChartData} />
              <DropoutAreaChart data={dropoutChartData} />
            </div>
            <GradeLineChart data={gradeChartData} />
          </>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;
