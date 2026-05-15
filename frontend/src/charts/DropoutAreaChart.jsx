/**
 * VidyaVahan — Dropout Area Chart
 * Shows dropout distribution using Recharts AreaChart
 * Uses $bucket aggregation data on the backend
 */
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.8125rem',
    }}>
      <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
        Dropout Range: {label}
      </p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

const DropoutAreaChart = ({ data }) => {
  if (!data?.length) {
    return (
      <div className="chart-container">
        <h3>📉 Dropout Bucket Distribution</h3>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 0' }}>No data available.</p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3>📉 Dropout Bucket Distribution (using $bucket)</h3>
      <ResponsiveContainer width="100%" height={320}>
        <AreaChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="colorSchools" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorDropouts" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
          <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Area type="monotone" dataKey="schools" name="Schools" stroke="#ef4444" fill="url(#colorSchools)" strokeWidth={2} />
          <Area type="monotone" dataKey="totalDropouts" name="Total Dropouts" stroke="#f59e0b" fill="url(#colorDropouts)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default DropoutAreaChart;
