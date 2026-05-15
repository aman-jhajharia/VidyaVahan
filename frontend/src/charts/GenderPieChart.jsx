/**
 * VidyaVahan — Gender Pie Chart
 * Shows gender distribution with Recharts PieChart
 */
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = ['#6366f1', '#06b6d4', '#10b981'];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div style={{
      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
      borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.8125rem',
    }}>
      <p style={{ fontWeight: 600, color: d.payload.fill }}>{d.name}</p>
      <p style={{ color: 'var(--text-secondary)' }}>Students: {d.value?.toLocaleString()}</p>
      <p style={{ color: 'var(--text-secondary)' }}>Pass Rate: {d.payload.passRate}%</p>
    </div>
  );
};

const RADIAN = Math.PI / 180;
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

const GenderPieChart = ({ data }) => {
  if (!data?.length) {
    return (
      <div className="chart-container">
        <h3>🧑‍🤝‍🧑 Gender Distribution</h3>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 0' }}>
          No data available.
        </p>
      </div>
    );
  }

  return (
    <div className="chart-container">
      <h3>🧑‍🤝‍🧑 Gender Distribution</h3>
      <ResponsiveContainer width="100%" height={320}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomLabel}
            outerRadius={120}
            innerRadius={50}
            dataKey="value"
            stroke="var(--bg-primary)"
            strokeWidth={3}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default GenderPieChart;
