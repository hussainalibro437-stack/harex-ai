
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
          background: 'linear-gradient(180deg, #171C24 0%, #20252D 55%, #171C24 100%)',
          borderRight: '1px solid rgba(198,107,69,0.22)',
        }}
      >
        <div
          className="brand"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            padding: '20px 18px',
            borderBottom: '1px solid rgba(232,226,217,0.10)',
            gap: 10,
          }}
        >
          <div style={{
            color: '#D99470',
            fontSize: 11,
            fontWeight: 900,
            letterSpacing: 2,
            padding: '5px 9px',
            border: '1px solid rgba(198,107,69,0.35)',
            borderRadius: 6,
            background: 'rgba(198,107,69,0.10)',
          }}>
            CREATED BY HASSAN
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}>
            <div
              className="brand-mark"
              style={{
                background: 'linear-gradient(135deg, #C66B45, #D99470)',
                boxShadow: '0 0 22px rgba(198,107,69,0.25)',
                borderRadius: 13,
                color: '#171C24',
                fontWeight: 900,
              }}
            >
              H
            </div>

            <div>
              <strong style={{
                fontSize: 19,
                letterSpacing: 1.5,
                color: '#E8E2D9',
              }}>
                HAREX <span style={{ color: '#D99470' }}>AI</span>
              </strong>

              <small style={{
                display: 'block',
                color: '#9A9A98',
                letterSpacing: 1.4,
                fontSize: 9,
              }}>
                INTELLIGENCE WORKSPACE
              </small>
            </div>
          </div>
        </div>

        <div className="sidebar-label" style={{
          color: '#D99470',
          letterSpacing: 2,
          paddingTop: 22,
        }}>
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
                  color: active ? '#E8E2D9' : '#B8B5B0',
                  background: active
                    ? 'linear-gradient(100deg, rgba(198,107,69,0.25), rgba(217,148,112,0.10))'
                    : 'transparent',
                  border: active
                    ? '1px solid rgba(198,107,69,0.38)'
                    : '1px solid transparent',
                }}
              >
                <Icon
                  size={17}
                  color={active ? '#D99470' : '#9A9A98'}
                />
                <span>{label}</span>
                {active && (
                  <ChevronRight
                    size={15}
                    style={{ marginLeft: 'auto' }}
                    color="#D99470"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div style={{
            margin: 12,
            padding: 13,
            borderRadius: 12,
            background: 'linear-gradient(135deg, rgba(198,107,69,0.15), rgba(217,148,112,0.06))',
            border: '1px solid rgba(198,107,69,0.22)',
          }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Sparkles size={16} color="#D99470" />
              <strong style={{ color: '#E8E2D9', fontSize: 12 }}>
                HAREX AI WORKSPACE
              </strong>
            </div>
            <small style={{
              color: '#B8B5B0',
              display: 'block',
              marginTop: 7,
            }}>
              Your intelligent business command center.
            </small>
          </div>

          <div className="sidebar-user">
            <div className="user-avatar" style={{
              background: 'linear-gradient(135deg, #C66B45, #D99470)',
              color: '#171C24',
            }}>
              {email.slice(0, 1).toUpperCase()}
            </div>
            <div className="user-info">
              <strong style={{ color: '#E8E2D9' }}>
                Owner Workspace
              </strong>
              <small style={{ color: '#B8B5B0' }}>
                {email}
              </small>
            </div>
          </div>

          <button
            className="signout-button"
            onClick={onSignOut}
            style={{ color: '#D99470' }}
          >
            <LogOut size={16} /> Sign out
          </button>

          <div style={{
            textAlign: 'center',
            padding: '13px 8px 17px',
            borderTop: '1px solid rgba(232,226,217,0.10)',
            marginTop: 12,
          }}>
            <small style={{ color: '#9A9A98', fontSize: 10 }}>
              CREATED WITH PRIDE BY
            </small>
            <div style={{
              color: '#D99470',
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: 1.5,
              marginTop: 4,
            }}>
              HASSAN
            </div>
            <small style={{ color: '#9A9A98', fontSize: 9 }}>
              HAREX AI © 2026
            </small>
          </div>
        </div>
      </aside>
    </>
  );
}
