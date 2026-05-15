/**
 * VidyaVahan — Block Ranking Page
 */
import useAnalytics from '../hooks/useAnalytics';
import FilterPanel from '../components/FilterPanel';
import { SkeletonTable } from '../components/Skeletons';

const BlockRankingPage = () => {
  const { blockRankingData, filters, filterOptions, applyFilters, resetFilters, loading } = useAnalytics();

  const getColor = (val, good, warn) => val >= good ? 'var(--success)' : val >= warn ? 'var(--warning)' : 'var(--error)';

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><span className="gradient-text">Block Performance Ranking</span></h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Blocks ranked by attendance, pass rate, and dropout rate</p>
      </div>
      <FilterPanel filters={filters} filterOptions={filterOptions} onApply={applyFilters} onReset={resetFilters} />
      {loading ? <SkeletonTable /> : blockRankingData.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-muted)' }}>No data available. Upload CSV to see rankings.</p>
        </div>
      ) : (
        <div className="glass-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
            <thead>
              <tr>
                {['Rank', 'District', 'Block', 'Schools', 'Students', 'Attendance %', 'Pass Rate %', 'Dropout Rate %'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '0.875rem 0.75rem', borderBottom: '2px solid var(--border)', color: 'var(--text-muted)', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {blockRankingData.map((b, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '0.875rem 0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: i < 3 ? 'linear-gradient(135deg, var(--primary), var(--accent))' : 'var(--bg-elevated)', color: i < 3 ? 'white' : 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 700 }}>{b.rank}</span>
                  </td>
                  <td style={{ padding: '0.875rem 0.75rem' }}>{b.district}</td>
                  <td style={{ padding: '0.875rem 0.75rem', fontWeight: 600, color: 'var(--primary-light)' }}>{b.block}</td>
                  <td style={{ padding: '0.875rem 0.75rem' }}>{b.schoolCount}</td>
                  <td style={{ padding: '0.875rem 0.75rem' }}>{b.totalStudents?.toLocaleString()}</td>
                  <td style={{ padding: '0.875rem 0.75rem', fontWeight: 600, color: getColor(b.avgStudentAttendance, 75, 50) }}>{b.avgStudentAttendance}%</td>
                  <td style={{ padding: '0.875rem 0.75rem', fontWeight: 600, color: getColor(b.avgPassPercentage, 70, 50) }}>{b.avgPassPercentage}%</td>
                  <td style={{ padding: '0.875rem 0.75rem', fontWeight: 600, color: b.dropoutRate <= 5 ? 'var(--success)' : b.dropoutRate <= 15 ? 'var(--warning)' : 'var(--error)' }}>{b.dropoutRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default BlockRankingPage;
