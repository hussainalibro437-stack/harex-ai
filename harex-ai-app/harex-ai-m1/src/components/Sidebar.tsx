
import {
  Activity, Bot, CalendarDays, Code2, Command,
  Globe2, LayoutDashboard, LogOut, MessageSquare,
  Settings, ShieldCheck, Users, Video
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
  const currentPage = window.location.hash.replace('#', '');

  function navigate(page: string) {
    window.location.hash = page;
    if (!page) window.location.hash = '';
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Bot size={23} /></div>
        <div>
          <strong>HAREX <span>AI</span></strong>
          <small>INTELLIGENCE SYSTEM</small>
        </div>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="side-nav">
        {menuItems.map(item => {
          const Icon = item.icon;
          const active = currentPage === item.page;

          return (
            <button
              key={item.label}
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => navigate(item.page)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.page === 'meetings' && (
                <span className="nav-badge">AI</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="workspace-label">SYSTEM</div>
        <button className="nav-item" onClick={() => navigate('settings')}>
          <Settings size={18} />
          <span>Settings</span>
        </button>
        <button className="nav-item" onClick={() => navigate('security')}>
          <ShieldCheck size={18} />
          <span>Security</span>
        </button>

        <div className="sidebar-user">
          <div className="user-avatar">{email.slice(0, 1).toUpperCase()}</div>
          <div className="user-info">
            <strong>Workspace Owner</strong>
            <small>{email}</small>
          </div>
          <button
            className="logout-button"
            onClick={onSignOut}
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
