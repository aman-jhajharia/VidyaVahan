/**
 * VidyaVahan — Dashboard Layout
 * Sidebar navigation + main content area
 */
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlineChartBar,
  HiOutlineCloudUpload,
  HiOutlineAcademicCap,
  HiOutlineUserGroup,
  HiOutlineCog,
  HiOutlineLogout,
  HiOutlineMenu,
  HiOutlineX,
  HiOutlineTrendingUp,
  HiOutlineCollection,
} from 'react-icons/hi';

const navItems = [
  { path: '/dashboard', icon: HiOutlineChartBar, label: 'Dashboard' },
  { path: '/analytics', icon: HiOutlineTrendingUp, label: 'Analytics' },
  { path: '/upload', icon: HiOutlineCloudUpload, label: 'Upload CSV' },
  { path: '/block-ranking', icon: HiOutlineCollection, label: 'Block Ranking' },
  { path: '/facet-analysis', icon: HiOutlineAcademicCap, label: 'Facet Analysis' },
];

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 40, display: 'none',
          }}
          className="mobile-overlay"
        />
      )}

      {/* Sidebar */}
      <aside
        style={{
          width: '260px',
          minWidth: '260px',
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          position: 'fixed',
          top: 0,
          left: sidebarOpen ? 0 : '-260px',
          height: '100vh',
          zIndex: 50,
          transition: 'left 0.3s ease',
        }}
        className="sidebar-aside"
      >
        {/* Logo */}
        <div style={{
          padding: '1.5rem', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: '0.75rem',
        }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '12px',
            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.25rem', fontWeight: 800, color: 'white',
          }}>
            V
          </div>
          <div>
            <h1 style={{ fontSize: '1.125rem', fontWeight: 700, lineHeight: 1.2 }}
              className="gradient-text">VidyaVahan</h1>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
              PERFORMANCE TRACKER
            </p>
          </div>
        </div>

        {/* Nav Links */}
        <nav style={{ flex: 1, padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              onClick={() => setSidebarOpen(false)}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: '0.75rem',
                padding: '0.75rem 1rem', borderRadius: '10px',
                textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500,
                color: isActive ? 'white' : 'var(--text-secondary)',
                background: isActive ? 'linear-gradient(135deg, var(--primary), var(--primary-dark))' : 'transparent',
                transition: 'all 0.2s ease',
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.classList.contains('active')) {
                  e.currentTarget.style.background = 'var(--bg-elevated)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }
              }}
              onMouseLeave={(e) => {
                const isActive = e.currentTarget.getAttribute('aria-current') === 'page';
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }
              }}
            >
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User info + logout */}
        <div style={{
          padding: '1rem', borderTop: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', gap: '0.75rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--accent), var(--primary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.875rem', fontWeight: 700, color: 'white',
            }}>
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'User'}
              </p>
              <p style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {user?.role?.replace('_', ' ') || 'Officer'}
              </p>
            </div>
          </div>
          <button onClick={handleLogout} style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%',
            padding: '0.5rem 0.75rem', background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '8px',
            color: 'var(--error)', fontSize: '0.8125rem', cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
            }}
          >
            <HiOutlineLogout size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{
        flex: 1, marginLeft: '0px', minHeight: '100vh',
        transition: 'margin-left 0.3s ease',
      }}
        className="main-content"
      >
        {/* Top bar */}
        <header style={{
          height: '64px', background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 1.5rem', position: 'sticky', top: 0, zIndex: 30,
        }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              background: 'var(--bg-elevated)', border: '1px solid var(--border)',
              borderRadius: '8px', padding: '0.5rem', cursor: 'pointer',
              color: 'var(--text-primary)', display: 'flex', alignItems: 'center',
            }}
            className="menu-toggle"
          >
            {sidebarOpen ? <HiOutlineX size={20} /> : <HiOutlineMenu size={20} />}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div className="pulse-dot" />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Live Data</span>
          </div>
        </header>

        {/* Page Content */}
        <div style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto' }}>
          <Outlet />
        </div>
      </main>

      <style>{`
        @media (min-width: 1024px) {
          .sidebar-aside {
            left: 0 !important;
          }
          .main-content {
            margin-left: 260px !important;
          }
          .menu-toggle {
            display: none !important;
          }
          .mobile-overlay {
            display: none !important;
          }
        }
        @media (max-width: 1023px) {
          .mobile-overlay {
            display: block !important;
          }
        }
      `}</style>
    </div>
  );
};

export default DashboardLayout;
