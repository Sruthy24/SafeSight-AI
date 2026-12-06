import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  LayoutDashboard,
  Home,
  UploadCloud,
  Cctv,
  FileSpreadsheet,
  BookOpen,
  Cpu,
  Clock,
  Calendar,
  UserCircle,
  Bot,
  AlertTriangle,
  BellRing,
  FileCheck2,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ theme }) {
  const [engineStatus, setEngineStatus] = useState({
    model_loaded: false,
    mode_label: 'Checking Engine...',
    is_custom_ppe: false
  });
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  useEffect(() => {
    // Check engine status
    api.getHealth()
      .then(data => {
        if (data.ai_engine) {
          setEngineStatus(data.ai_engine);
        }
      })
      .catch(() => {
        setEngineStatus({
          model_loaded: false,
          mode_label: 'Engine Offline',
          is_custom_ppe: false
        });
      });

    // Check unread supervisor alerts
    api.getAlerts({ unread: true })
      .then(res => setUnreadAlerts(res.unread_count || 0))
      .catch(() => setUnreadAlerts(0));

    // Update time clock every second
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Close sidebar when window resizes to desktop size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 900) setMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const navItems = [
    { to: '/',             label: 'Dashboard',           icon: Home },
    { to: '/upload',       label: 'Image Detection',     icon: UploadCloud },
    { to: '/live-monitor', label: 'Video Detection',     icon: Cctv },
    { to: '/documents',    label: 'Documents',           icon: BookOpen },
    { to: '/documents?tab=kb', label: 'Knowledge Base',  icon: FileSpreadsheet },
    { to: '/reports',      label: 'Reports',             icon: FileCheck2 },
    { to: '/assistant',    label: 'AI Assistant',        icon: Bot, badge: 'AI' },
    { to: '/incidents',    label: 'Incidents',           icon: AlertTriangle },
    { to: '/alerts',       label: 'Safety Alerts',       icon: BellRing, count: unreadAlerts },
    { to: '/audit',        label: 'Audit Log',           icon: LayoutDashboard },
  ];

  const handleNavClick = () => {
    // Close mobile sidebar after navigation
    setMobileOpen(false);
  };

  const sidebarContent = (
    <aside className={`sidebar${mobileOpen ? ' open' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-header">
        <div className="logo-badge">
          <ShieldAlert size={24} />
        </div>
        <div className="brand-text">
          <h1>SafeSight AI</h1>
          <span>Workplace Safety Vision</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={handleNavClick}
            >
              <Icon size={18} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge && (
                <span style={{
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  background: '#0284c7',
                  color: '#fff',
                  padding: '1px 6px',
                  borderRadius: '10px'
                }}>
                  {item.badge}
                </span>
              )}
              {item.count > 0 && (
                <span style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  background: '#ef4444',
                  color: '#fff',
                  padding: '1px 6px',
                  borderRadius: '10px'
                }}>
                  {item.count}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* System Status Indicators */}
      <div className="sidebar-footer">
        {/* Logged-in user */}
        {user && (
          <div className="system-status-indicator" style={{ gap: '8px' }}>
            <UserCircle size={14} color="#38bdf8" style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>SIGNED IN AS</div>
              <div style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {user.full_name || user.email}
              </div>
            </div>
          </div>
        )}

        <div className="system-status-indicator">
          <Cpu size={14} color="#38bdf8" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>AI ENGINE</div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {engineStatus.mode_label}
            </div>
          </div>
          <div className={`status-dot ${engineStatus.model_loaded ? '' : 'offline'}`} />
        </div>

        <div className="system-status-indicator">
          <Calendar size={14} color="#A7F3D0" />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.70rem', color: '#A0B4AA' }}>TODAY</div>
            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#f8fafc' }}>
              {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </div>

        <div className="system-status-indicator">
          <Clock size={14} color="#A7F3D0" />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.70rem', color: '#A0B4AA' }}>LOCAL TIME</div>
            <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#f8fafc' }}>
              {currentTime}
            </div>
          </div>
        </div>

        {/* Sidebar Logout Button */}
        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            width: '100%',
            padding: '8px 12px',
            marginTop: '4px',
            borderRadius: '8px',
            background: 'rgba(239, 68, 68, 0.15)',
            color: '#FCA5A5',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            cursor: 'pointer',
            fontSize: '0.8rem',
            fontWeight: 600,
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#ef4444';
            e.currentTarget.style.color = '#ffffff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
            e.currentTarget.style.color = '#FCA5A5';
          }}
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>

        <div style={{ fontSize: '0.68rem', color: '#88A397', textAlign: 'center', marginTop: '4px' }}>
          SafeSight AI • Milestone 4
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Mobile Hamburger Toggle Button */}
      <button
        className="sidebar-mobile-toggle"
        onClick={() => setMobileOpen(prev => !prev)}
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Overlay backdrop (mobile only) */}
      <div
        className={`sidebar-overlay${mobileOpen ? ' open' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar itself */}
      {sidebarContent}
    </>
  );
}
