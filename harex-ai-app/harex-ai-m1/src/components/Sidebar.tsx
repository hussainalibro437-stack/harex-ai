
import { useState } from 'react';
import {
  Activity, Bot, CalendarDays, Code2, Globe2,
  LayoutDashboard, LogOut, Menu, MessageSquare,
  Settings, ShieldCheck, Users, Video, X,
  Sparkles, ChevronRight
} from 'lucide-react';

type SidebarProps = {
  email: string;
  onSignOut: () => void;
};

const menuItems = [
  { label: 'Overview', icon: LayoutDashboard, page: 'overview' },
  { label: 'AI Command', icon: MessageSquare, page: 'command' },
  { label: 'Agent Team', icon: Bot, page: 'agents' },
  { label: 'Agent Meetings', icon: Video, page: 'meetings' },
  { label: 'Tasks', icon: Activity, page: 'tasks' },
  { label: 'Connected Accounts', icon: Globe2, page: 'accounts' },
  { label: 'Content Studio', icon: Code2, page: 'content' },
  { label: 'Websites & Code', icon: Code2, page: 'websites' },
  { label: 'Business', icon: Users, page: 'business' },
  { label: 'Calendar', icon: CalendarDays, page: 'calendar' },
  { label: 'Settings', icon: Settings, page: 'settings' },
  { label: 'Security', icon: ShieldCheck, page: 'security' },
];

export default function Sidebar({ email, onSignOut }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentPage = window.location.hash.replace('#', '') || 'overview';

  const navigate = (page: string) => {
    window.location.hash = page;
    setMobileOpen(false);
  };

  return (
    <>
      <button
        className="mobile-menu-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? <X /> : <Menu />}
      </button>

      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
        style={{
          background: 'linear-gradient(180deg, #10152b 0%, #111a35 55%, #15132e 100%)',
          borderRight: '1px solid rgba(130,150,255,0.18)',
        }}
      >
        <div
          className="brand"
          style={{
            padding: '24px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.09)',
            gap: 12,
          }}
        >
          <div
            className="brand-mark"
            style={{
              background: 'linear-gradient(135deg, #4778ff, #a34dff)',
              boxShadow: '0 0 24px rgba(110,90,255,0.45)',
              borderRadius: 13,
              color: '#fff',
              fontWeight: 900,
            }}
          >
            H
          </div>

          <div>
            <strong
              style={{
                fontSize: 19,
                letterSpacing: 1.5,
                color: '#ffffff',
              }}
            >
              HAREX <span style={{ color: '#9d83ff' }}>AI</span>
            </strong>
            <small
              style={{
                display: 'block',
                color: '#9ca9d2',
                letterSpacing: 1.4,
                fontSize: 9,
              }}
            >
              INTELLIGENCE WORKSPACE
            </small>
          </div>
        </div>

        <div
          className="sidebar-label"
          style={{
            color: '#8294c7',
            letterSpacing: 2,
            paddingTop: 22,
          }}
        >
          MAIN WORKSPACE
        </div>

        <nav className="sidebar-nav" style={{ padding: '8px 10px' }}>
          {menuItems.map(({ label, icon: Icon, page }) => {
            const active = currentPage === page;

            return (
              <button
                key={page}
                className={`nav-item ${active ? 'active' : ''}`}
                onClick={() => navigate(page)}
                style={{
                  marginBottom: 5,
                  borderRadius: 10,
                  color: active ? '#ffffff' : '#b7c2e2',
                  background: active
                    ? 'linear-gradient(100deg, rgba(76,112,255,0.35), rgba(156,83,255,0.22))'
                    : 'transparent',
                  border: active
                    ? '1px solid rgba(132,143,255,0.35)'
                    : '1px solid transparent',
                  boxShadow: active
                    ? '0 5px 18px rgba(75,90,220,0.15)'
                    : 'none',
                }}
              >
                <Icon
                  size={17}
                  color={active ? '#a99aff' : '#93a4ce'}
                />
                <span>{label}</span>
                {active && (
                  <ChevronRight
                    size={15}
                    style={{ marginLeft: 'auto' }}
                    color="#b7a4ff"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div
            style={{
              margin: '12px',
              padding: 13,
              borderRadius: 12,
              background: 'linear-gradient(135deg, rgba(65,105,255,0.19), rgba(159,75,255,0.17))',
              border: '1px solid rgba(140,135,255,0.22)',
            }}
          >
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Sparkles size={16} color="#b49aff" />
              <strong style={{ color: '#e4e6ff', fontSize: 12 }}>
                HAREX AI WORKSPACE
              </strong>
            </div>
            <small style={{ color: '#aeb9df', display: 'block', marginTop: 7 }}>
              Your intelligent business command center.
            </small>
          </div>

          <div className="sidebar-user">
            <div
              className="user-avatar"
              style={{
                background: 'linear-gradient(135deg, #4778ff, #a34dff)',
                color: '#fff',
              }}
            >
              {email.slice(0, 1).toUpperCase()}
            </div>

            <div className="user-info">
              <strong style={{ color: '#ffffff' }}>Owner Workspace</strong>
              <small style={{ color: '#aab6d9' }}>{email}</small>
            </div>
          </div>

          <button
            className="signout-button"
            onClick={onSignOut}
            style={{ color: '#ff9baf' }}
          >
            <LogOut size={16} /> Sign out
          </button>

          <div
            style={{
              textAlign: 'center',
              padding: '13px 8px 17px',
              borderTop: '1px solid rgba(255,255,255,0.09)',
              marginTop: 12,
            }}
          >
            <small style={{ color: '#8290b9', fontSize: 10 }}>
              CREATED BY
            </small>
            <div
              style={{
                color: '#c5b5ff',
                fontWeight: 800,
                fontSize: 14,
                letterSpacing: 1.2,
                marginTop: 4,
              }}
            >
              HASSAN
            </div>
            <small style={{ color: '#7180a9', fontSize: 9 }}>
              HAREX AI © 2026
            </small>
          </div>
        </div>
      </aside>
    </>
  );
}
