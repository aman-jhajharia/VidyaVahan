/**
 * VidyaVahan — KPI Card Component
 * Displays a single key performance indicator with icon and trend
 */
const KPICard = ({ title, value, subtitle, icon, color = 'var(--primary)', trend }) => {
  return (
    <div className="glass-card fade-in" style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Background decoration */}
      <div style={{
        position: 'absolute', top: '-20px', right: '-20px',
        width: '80px', height: '80px', borderRadius: '50%',
        background: color, opacity: 0.08,
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {title}
          </p>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
            {value ?? '—'}
          </h3>
          {subtitle && (
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              {subtitle}
            </p>
          )}
          {trend && (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
              marginTop: '0.5rem', padding: '0.2rem 0.5rem', borderRadius: '6px',
              background: trend > 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: trend > 0 ? 'var(--success)' : 'var(--error)',
              fontSize: '0.7rem', fontWeight: 600,
            }}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </div>
          )}
        </div>
        <div style={{
          width: '44px', height: '44px', borderRadius: '12px',
          background: `${color}18`, display: 'flex',
          alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem',
          color: color, flexShrink: 0,
        }}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default KPICard;
