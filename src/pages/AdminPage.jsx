import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Layers,
  Sparkles,
  ExternalLink,
  LogOut,
  Sliders,
  FolderOpen,
} from 'lucide-react';

export function AdminPage() {
  const navigate = useNavigate();

  return (
    <div className="admin-layout">
      {/* Studio Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <div className="studio-logo">
            <BookOpen size={20} color="var(--color-gold)" />
            <span>ATELIER</span>
            <span className="studio-logo-badge">STUDIO</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Layers size={18} />
            <span>Albums Registry</span>
          </NavLink>

          <NavLink
            to="/scan"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Sparkles size={18} />
            <span>Scan Client QR</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">AS</div>
            <div className="user-info">
              <span className="user-name">Atelier Studio</span>
              <span className="user-role">Lead Photographer</span>
            </div>
          </div>

          <button
            className="order-btn"
            onClick={() => navigate('/login')}
            title="Log Out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        <header className="admin-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
              Studio Workspace /
            </span>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-gold)', fontWeight: 600 }}>
              Wedding Photobook Production
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => navigate('/scan')}
              className="btn-secondary"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
            >
              <span>Scan QR</span>
            </button>
          </div>
        </header>

        <Outlet />
      </div>
    </div>
  );
}
