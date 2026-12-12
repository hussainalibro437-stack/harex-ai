
import { useState, useEffect } from 'react';
import {
  Activity, Bot, CalendarDays, Code2, Command,
  Globe2, LayoutDashboard, LogOut, Menu,
  MessageSquare, Settings, ShieldCheck, Users,
  Video, X
} from 'lucide-react';

type SidebarProps = {
  email: string;
  onSignOut: () => void;
};

const menuItems = [
  { label: 'Overview', icon: LayoutDashboard, page: '' },
  { label: 'AI Command', icon: Command, page: 'command' },
  { label: 'Agent Team', icon: Bot, page: 'agents' },
  { label: 'Agent Meetings', icon: Users, page: 'meetings' },
  { label: 'Tasks', icon: Activity, page: 'tasks' },
  { label: 'Connected Accounts', icon: Globe2, page: 'accounts' },
  { label: 'Content Studio', icon: Video, page: 'content' },
  { label: 'Websites & Code', icon: Code2, page: 'websites' },
  { label: 'Business', icon: MessageSquare, page: 'business' },
  { label: 'Calendar', icon: CalendarDays, page: 'calendar' },
];

export default function Sidebar({ email, onSignOut }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(
    window.location.hash.replace('#', '')
  );

  useEffect(() => {
    const updatePage = () => {
      setCurrentPage(window.location.hash.replace('#', ''));
      setMobileOpen(false);
    };

    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  function navigate(page: string) {
    window.location.hash = page;
    setCurrentPage(page);
    setMobileOpen(false);
  }

  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="side-brand">
        <div className="mini-mark">
          <Bot size={23} />
        </div>

        <div>
          <strong>HAREX <span>AI</span></strong>
          <small>INTELLIGENCE SYSTEM</small>
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileOpen(open => !open)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="harex-navigation"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className="workspace-chip">
        <span className="online-dot" />
        OWNER WORKSPACE
      </div>

      <div className="nav-caption">WORKSPACE</div>

      <nav id="harex-navigation">
        {menuItems.map(item => {
          const Icon = item.icon;
          const active = currentPage === item.page;

          return (
            <button
              type="button"
              key={item.label}
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => navigate(item.page)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.page === 'meetings' && (
                <span className="nav-count">AI</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="nav-caption system-caption">SYSTEM</div>

      <button
        type="button"
        className={`nav-item ${currentPage === 'settings' ? 'active' : ''}`}
        onClick={() => navigate('settings')}
      >
        <Settings size={18} />
        <span>Settings</span>
      </button>

      <button
        type="button"
        className={`nav-item ${currentPage === 'security' ? 'active' : ''}`}
        onClick={() => navigate('security')}
      >
        <ShieldCheck size={18} />
        <span>Security</span>
      </button>

      <div className="sidebar-bottom">
        <div className="user-avatar">
          {email.slice(0, 1).toUpperCase()}
        </div>

        <div className="user-meta">
          <strong>Workspace Owner</strong>
          <small>{email}</small>
        </div>

        <button
          type="button"
          className="logout"
          onClick={onSignOut}
          title="Sign out"
        >
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}
