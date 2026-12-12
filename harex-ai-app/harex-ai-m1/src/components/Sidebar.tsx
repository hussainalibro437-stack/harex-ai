
import { useState } from 'react';
import {
  Activity, Bot, CalendarDays, Code2, Globe2,
  LayoutDashboard, LogOut, Menu, MessageSquare,
  Settings, ShieldCheck, Users, Video, X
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
        <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">H</div>
          <div><strong>HAREX AI</strong><small>INTELLIGENCE WORKSPACE</small></div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {menuItems.map(({ label, icon: Icon, page }) => (
            <button
              key={page}
              className={`nav-item ${currentPage === page ? 'active' : ''}`}
              onClick={() => navigate(page)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">{email.slice(0, 1).toUpperCase()}</div>
            <div className="user-info">
              <strong>Owner Workspace</strong>
              <small>{email}</small>
            </div>
          </div>
          <button className="signout-button" onClick={onSignOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
