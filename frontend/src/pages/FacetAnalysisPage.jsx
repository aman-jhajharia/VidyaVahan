/**
 * VidyaVahan — Facet Analysis Page
 * Shows $facet multi-dimensional analysis with benchmark comparison
 */
import { useState, useEffect, useMemo } from 'react';
import { analyticsAPI } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SkeletonChart } from '../components/Skeletons';

const FacetAnalysisPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await analyticsAPI.getFacetAnalysis({});
        setData(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const blockChartData = useMemo(() => {
    if (!data?.blockAnalytics) return [];
    return data.blockAnalytics.slice(0, 15).map(b => ({
      name: b.block, passRate: b.avgPassPercentage, attendance: b.avgAttendance,
    }));
  }, [data?.blockAnalytics]);

  const gradeChartData = useMemo(() => {
    if (!data?.gradeAnalytics) return [];
    return data.gradeAnalytics.map(g => ({
      name: `Grade ${g.grade}`, passRate: g.avgPassPercentage, attendance: g.avgAttendance,
    }));
  }, [data?.gradeAnalytics]);

  const genderChartData = useMemo(() => {
    if (!data?.genderAnalytics) return [];
    return data.genderAnalytics.map(g => ({
      name: g.gender, passRate: g.avgPassPercentage, students: g.totalStudents,
    }));
  }, [data?.genderAnalytics]);

  if (loading) return <div className="fade-in"><SkeletonChart /><br/><SkeletonChart /></div>;

  return (
    <div className="fade-in">
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}><span className="gradient-text">$facet Multi-Dimensional Analysis</span></h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Single query returns block, grade, and gender analytics simultaneously
        </p>
      </div>

      {/* Benchmark Card */}
      {data?.benchmark && (
        <div className="glass-card" style={{ marginBottom: '1.5rem', borderColor: 'var(--primary)' }}>
          <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--primary-light)' }}>
            ⚡ Performance Benchmark: $facet vs Separate Queries
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>$facet (Single Query)</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--success)' }}>{data.benchmark.facetQueryTimeMs}ms</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>3 Separate Queries</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--warning)' }}>{data.benchmark.separateQueriesTimeMs}ms</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Improvement</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent)' }}>{data.benchmark.improvement}</p>
            </div>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '1rem', lineHeight: 1.6 }}>
            {data.benchmark.explanation}
          </p>
        </div>
      )}

      {/* $facet Explanation */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.5rem' }}>
        <h4 style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--accent)' }}>💡 How $facet Works</h4>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
          <code style={{ color: 'var(--primary-light)', background: 'var(--bg-primary)', padding: '0.1rem 0.3rem', borderRadius: '4px' }}>$facet</code> runs 
          multiple sub-pipelines within a single aggregation query. Instead of 3 separate DB round trips (block, grade, gender), 
          MongoDB processes all 3 analyses in one pass over the data. This reduces network latency and ensures atomic data consistency.
        </p>
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
        <div className="chart-container">
          <h3>📊 Block Analytics (from $facet)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={blockChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10 }} />
              <Bar dataKey="passRate" name="Pass Rate %" fill="#6366f1" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3>📈 Grade Analytics (from $facet)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={gradeChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10 }} />
              <Bar dataKey="passRate" name="Pass Rate %" fill="#06b6d4" radius={[4,4,0,0]} />
              <Bar dataKey="attendance" name="Attendance %" fill="#10b981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3>🧑‍🤝‍🧑 Gender Analytics (from $facet)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={genderChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 10 }} />
              <Bar dataKey="students" name="Total Students" fill="#8b5cf6" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default FacetAnalysisPage;
