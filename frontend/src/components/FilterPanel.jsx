/**
 * VidyaVahan — Filter Panel Component
 * Multi-dimensional filter controls for analytics
 */
import { useState, useEffect } from 'react';
import { HiOutlineFilter, HiOutlineRefresh } from 'react-icons/hi';

const FilterPanel = ({ filters, filterOptions, onApply, onReset }) => {
  const [local, setLocal] = useState(filters);

  useEffect(() => {
    setLocal(filters);
  }, [filters]);

  const handleChange = (key, value) => {
    setLocal((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApply(local);
  };

  const handleReset = () => {
    const empty = { district: '', block: '', grade: '', gender: '', schoolType: '', year: '' };
    setLocal(empty);
    onReset();
  };

  const selectStyle = {
    flex: '1 1 160px',
    minWidth: '140px',
  };

  return (
    <div className="glass-card fade-in" style={{ marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <HiOutlineFilter size={18} style={{ color: 'var(--primary)' }} />
          <h3 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Filters</h3>
        </div>
        <button onClick={handleReset} className="btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}>
          <HiOutlineRefresh size={14} /> Reset
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}>
        <div style={selectStyle}>
          <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>District</label>
          <select className="input-field" value={local.district} onChange={(e) => handleChange('district', e.target.value)}>
            <option value="">All Districts</option>
            {filterOptions.districts?.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div style={selectStyle}>
          <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Block</label>
          <select className="input-field" value={local.block} onChange={(e) => handleChange('block', e.target.value)}>
            <option value="">All Blocks</option>
            {filterOptions.blocks?.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>

        <div style={selectStyle}>
          <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Grade</label>
          <select className="input-field" value={local.grade} onChange={(e) => handleChange('grade', e.target.value)}>
            <option value="">All Grades</option>
            {filterOptions.grades?.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div style={selectStyle}>
          <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Gender</label>
          <select className="input-field" value={local.gender} onChange={(e) => handleChange('gender', e.target.value)}>
            <option value="">All Genders</option>
            {filterOptions.genders?.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div style={selectStyle}>
          <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>School Type</label>
          <select className="input-field" value={local.schoolType} onChange={(e) => handleChange('schoolType', e.target.value)}>
            <option value="">All Types</option>
            {filterOptions.schoolTypes?.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div style={selectStyle}>
          <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Year</label>
          <select className="input-field" value={local.year} onChange={(e) => handleChange('year', e.target.value)}>
            <option value="">All Years</option>
            {filterOptions.years?.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <button onClick={handleApply} className="btn-primary" style={{ flex: '0 0 auto' }}>
          Apply Filters
        </button>
      </div>
    </div>
  );
};

export default FilterPanel;
