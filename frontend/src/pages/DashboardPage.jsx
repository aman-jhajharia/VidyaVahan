/**
 * VidyaVahan — Dashboard Page
 * Main analytics dashboard with KPI cards, filters, and charts.
 * 
 * useMemo OPTIMIZATION IN ACTION:
 * All chart data (districtChartData, genderChartData, etc.) is
 * derived using useMemo in the useAnalytics hook.
 * This means: changing a filter only recalculates affected data,
 * not ALL chart data.
 */
import { HiOutlineAcademicCap, HiOutlineUserGroup, HiOutlineChartBar, HiOutlineTrendingDown } from 'react-icons/hi';
import useAnalytics from '../hooks/useAnalytics';
import KPICard from '../components/KPICard';
import FilterPanel from '../components/FilterPanel';
import DistrictBarChart from '../charts/DistrictBarChart';
import GenderPieChart from '../charts/GenderPieChart';
import GradeLineChart from '../charts/GradeLineChart';
import DropoutAreaChart from '../charts/DropoutAreaChart';
import { SkeletonCard, SkeletonChart } from '../components/Skeletons';

const DashboardPage = () => {
  const {
    rawData, districtChartData, genderChartData, gradeChartData, dropoutChartData,
    filters, filterOptions, applyFilters, resetFilters, loading, error,
  } = useAnalytics();

  if (error) {
    return (
      <div className="fade-in" style={{ textAlign: 'center', padding: '3rem' }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
        <h2 style={{ color: 'var(--error)', marginBottom: '0.5rem' }}>Failed to load analytics</h2>
        <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
      </div>
    );
  }

  const summary = rawData.summary;

  return (
    <div className="fade-in">
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>
          <span className="gradient-text">Dashboard</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          District school performance overview
        </p>
      </div>

      {/* Filters */}
      <FilterPanel filters={filters} filterOptions={filterOptions} onApply={applyFilters} onReset={resetFilters} />

      {/* KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}
        className="stagger-children"
      >
        {loading ? (
          <>
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </>
        ) : (
          <>
            <KPICard
              title="Total Schools"
              value={summary?.totalSchools?.toLocaleString() || '0'}
              subtitle={`${summary?.totalRecords || 0} records`}
              icon={<HiOutlineAcademicCap />}
              color="var(--primary)"
            />
            <KPICard
              title="Total Students"
              value={summary?.totalStudents?.toLocaleString() || '0'}
              subtitle={`${summary?.totalEnrolled?.toLocaleString() || 0} enrolled`}
              icon={<HiOutlineUserGroup />}
              color="var(--accent)"
            />
            <KPICard
              title="Avg Pass Rate"
              value={`${summary?.avgPassPercentage || 0}%`}
              subtitle={`Teacher Attendance: ${summary?.avgTeacherAttendance || 0}%`}
              icon={<HiOutlineChartBar />}
              color="var(--success)"
            />
            <KPICard
              title="Total Dropouts"
              value={summary?.totalDropouts?.toLocaleString() || '0'}
              subtitle={`Avg Attendance: ${summary?.avgStudentAttendance || 0}%`}
              icon={<HiOutlineTrendingDown />}
              color="var(--error)"
            />
          </>
        )}
      </div>

      {/* Charts Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))',
        gap: '1.5rem',
      }}
        className="stagger-children"
      >
        {loading ? (
          <>
            <SkeletonChart /><SkeletonChart /><SkeletonChart /><SkeletonChart />
          </>
        ) : (
          <>
            <DistrictBarChart data={districtChartData} />
            <GenderPieChart data={genderChartData} />
            <GradeLineChart data={gradeChartData} />
            <DropoutAreaChart data={dropoutChartData} />
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
