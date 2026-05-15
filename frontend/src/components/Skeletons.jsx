/**
 * VidyaVahan — Loading Skeleton Components
 */
export const SkeletonCard = () => (
  <div className="glass-card" style={{ padding: '1.5rem' }}>
    <div className="skeleton" style={{ width: '60%', height: '12px', marginBottom: '0.75rem' }} />
    <div className="skeleton" style={{ width: '40%', height: '28px', marginBottom: '0.5rem' }} />
    <div className="skeleton" style={{ width: '80%', height: '12px' }} />
  </div>
);

export const SkeletonChart = () => (
  <div className="glass-card" style={{ padding: '1.5rem', height: '360px' }}>
    <div className="skeleton" style={{ width: '30%', height: '16px', marginBottom: '1rem' }} />
    <div className="skeleton" style={{ width: '100%', height: 'calc(100% - 32px)', borderRadius: '12px' }} />
  </div>
);

export const SkeletonTable = () => (
  <div className="glass-card" style={{ padding: '1.5rem' }}>
    <div className="skeleton" style={{ width: '30%', height: '16px', marginBottom: '1rem' }} />
    {[...Array(5)].map((_, i) => (
      <div key={i} className="skeleton" style={{ width: '100%', height: '40px', marginBottom: '0.5rem' }} />
    ))}
  </div>
);
