
import { useEffect, useState } from 'react';
import {
  Activity, ArrowUpRight, Bot, CheckCircle2, Clock3,
  Command, Globe2, ShieldCheck, Sparkles, Zap,
  Users, ListTodo, RefreshCw
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import CommandCenter from './CommandCenter';
import AgentTeam from './AgentTeam';
import AgentMeetings from './AgentMeetings';
import WorkspaceModules from './WorkspaceModules';

import { supabase } from '../lib/supabase';
import type { DashboardCounts, Profile } from '../types';

const initialCounts: DashboardCounts = {
  agents: 0,
  tasks: 0,
  accounts: 0,
  approvals: 0,
};

const modulePages = [
  'tasks',
  'accounts',
  'content',
  'websites',
  'business',
  'calendar',
  'settings',
  'security',
  'users',
  'approvals',
];

export default function Dashboard({
  profile,
  onSignOut,
}: {
  profile: Profile;
  onSignOut: () => void;
}) {
  const [counts, setCounts] = useState(initialCounts);
  const [users, setUsers] = useState(0);
  const [activity, setActivity] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [currentPage, setCurrentPage] = useState(
    window.location.hash.replace('#', '') || 'overview'
  );

  const loadDashboard = async () => {
    if (!supabase) {
      setError('Supabase connection unavailable.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    const results = await Promise.all([
      supabase.from('agent_roles').select('id', { count: 'exact', head: true }),
      supabase.from('agent_tasks').select('id', { count: 'exact', head: true }).in('status', ['queued', 'running']),
      supabase.from('connected_accounts').select('id', { count: 'exact', head: true }).eq('status', 'connected'),
      supabase.from('approvals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('agent_runs').select('id, objective, status, created_at').order('created_at', { ascending: false }).limit(5),
      supabase.from('approvals').select('id, title, description, status, created_at').eq('status', 'pending').order('created_at', { ascending: false }).limit(5),
    ]);

    const failed = results.find((result) => result.error);

    if (failed?.error) {
      setError(failed.error.message);
    }

    setCounts({
      agents: results[0].count ?? 0,
      tasks: results[1].count ?? 0,
      accounts: results[2].count ?? 0,
      approvals: results[3].count ?? 0,
    });

    setUsers(results[4].count ?? 0);
    setActivity(results[5].data ?? []);
    setPending(results[6].data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    const changePage = () => {
      setCurrentPage(
        window.location.hash.replace('#', '') || 'overview'
      );
    };

    window.addEventListener('hashchange', changePage);

    void loadDashboard();

    return () => {
      window.removeEventListener('hashchange', changePage);
    };
  }, []);

  const go = (page: string) => {
    window.location.hash = page;
  };

  const stats = [
    { label: 'AI AGENTS', value: counts.agents, icon: Bot, page: 'agents' },
    { label: 'ACTIVE TASKS', value: counts.tasks, icon: ListTodo, page: 'tasks' },
    { label: 'CONNECTED ACCOUNTS', value: counts.accounts, icon: Globe2, page: 'accounts' },
    { label: 'PENDING APPROVALS', value: counts.approvals, icon: ShieldCheck, page: 'approvals' },
    { label: 'WORKSPACE USERS', value: users, icon: Users, page: 'users' },
  ];

  const pageTitles: Record<string, string> = {
    overview: 'Overview',
    command: 'AI Command',
    agents: 'Agent Team',
    meetings: 'Agent Meetings',
    tasks: 'Tasks',
    accounts: 'Connected Accounts',
    content: 'Content Studio',
    websites: 'Websites & Code',
    business: 'Business Center',
    calendar: 'Calendar',
    settings: 'Settings',
    security: 'Security',
    users: 'User Management',
    approvals: 'Approvals',
  };

  const pageTitle = pageTitles[currentPage] ?? 'Overview';

  if (profile.role !== 'owner') {
    return (
      <div className="app-shell">
        <Sidebar
          email={profile.email ?? 'member'}
          onSignOut={onSignOut}
        />

        <main className="main-area">
          <div className="dashboard-content">
            <h1>Workspace access required</h1>
            <p>Your account does not have Owner privileges.</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        email={profile.email ?? 'owner'}
        onSignOut={onSignOut}
      />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            HAREX AI <span>/</span> <strong>{pageTitle}</strong>
          </div>

          <div className="top-actions">
            <button className="hero-button" onClick={loadDashboard}>
              <RefreshCw size={14} /> Refresh
            </button>

            <div className="system-status">
              <i /> OWNER WORKSPACE
            </div>

            <div className="top-avatar">
              {(profile.display_name ?? profile.email ?? 'H')
                .slice(0, 1)
                .toUpperCase()}
            </div>
          </div>
        </header>

        {currentPage === 'command' ? (
          <CommandCenter />
        ) : currentPage === 'agents' ? (
          <AgentTeam />
        ) : currentPage === 'meetings' ? (
          <AgentMeetings />
        ) : modulePages.includes(currentPage) ? (
          <WorkspaceModules page={currentPage} />
        ) : (
          <div className="dashboard-content">
            <section className="welcome-row">
              <div>
                <div className="eyebrow">
                  <span className="live-pulse" />
                  PRIVATE OWNER COMMAND CENTER
                </div>

                <h1>
                  Welcome to HAREX AI<span>.</span>
                </h1>

                <p>
                  Manage your digital workforce from one place.
                </p>
              </div>

              <div className="date-chip">
                <Clock3 size={15} /> OWNER ACCESS
              </div>
            </section>

            {error && (
              <div className="notice warning">{error}</div>
            )}

            <section className="stat-grid">
              {stats.map(({ label, value, icon: Icon, page }) => (
                <article
                  className="stat-card"
                  key={label}
                  onClick={() => go(page)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="stat-top">
                    <span>{label}</span>
                    <Icon size={17} />
                  </div>

                  <div className="stat-value">
                    {loading ? '—' : String(value).padStart(2, '0')}
                  </div>

                  <div className="stat-note">
                    <span className="tiny-dot" />
                    Live database count
                  </div>
                </article>
              ))}
            </section>

            <section className="hero-panel">
              <div className="hero-copy">
                <div className="hero-tag">
                  <Sparkles size={13} /> HAREX INTELLIGENCE
                </div>

                <h2>
                  Your digital workforce.
                  <br />
                  <span>One command away.</span>
                </h2>

                <p>
                  Research, create, build and manage your business
                  with seven AI agents.
                </p>

                <button
                  className="hero-button"
                  onClick={() => go('command')}
                >
                  Open AI Command <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="orb-scene">
                <div className="orb-ring ring-one" />
                <div className="orb-ring ring-two" />
                <div className="orb-ring ring-three" />

                <div className="orb-core">
                  <Command size={34} />
                </div>

                <div className="orbit-label label-a">
                  <Zap size={13} /> THINK
                </div>

                <div className="orbit-label label-b">
                  <Bot size={13} /> BUILD
                </div>

                <div className="orbit-label label-c">
                  <CheckCircle2 size={13} /> DELIVER
                </div>
              </div>
            </section>

            <section className="lower-grid">
              <article className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">LIVE FEED</span>
                    <h3>Recent agent activity</h3>
                  </div>

                  <span className="subtle-pill">Latest 5</span>
                </div>

                {activity.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <Activity size={20} />
                    </div>

                    <strong>No agent activity yet</strong>
                    <p>Agent runs will appear here.</p>
                  </div>
                ) : (
                  activity.map((item) => (
                    <div className="step-row" key={item.id}>
                      <span className="step-number">
                        <Activity size={15} />
                      </span>

                      <div>
                        <strong>{item.objective}</strong>
                        <small>
                          {item.status} · {new Date(item.created_at).toLocaleString()}
                        </small>
                      </div>
                    </div>
                  ))
                )}
              </article>

              <article className="panel quick-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">OWNER CONTROL</span>
                    <h3>Pending approvals</h3>
                  </div>

                  <span className="subtle-pill">
                    {pending.length} waiting
                  </span>
                </div>

                {pending.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">
                      <ShieldCheck size={20} />
                    </div>

                    <strong>All caught up</strong>
                    <p>No pending approvals found.</p>
                  </div>
                ) : (
                  pending.map((item) => (
                    <div className="step-row" key={item.id}>
                      <span className="step-number">
                        <ShieldCheck size={15} />
                      </span>

                      <div>
                        <strong>{item.title}</strong>
                        <small>
                          {item.description ?? 'Awaiting owner review'}
                        </small>
                      </div>

                      <span className="step-soon">PENDING</span>
                    </div>
                  ))
                )}
              </article>
            </section>

            <section className="panel quick-panel" style={{ marginTop: 20 }}>
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">QUICK ACCESS</span>
                  <h3>Workspace management</h3>
                </div>
              </div>

              <div
                className="step-row"
                onClick={() => go('users')}
                style={{ cursor: 'pointer' }}
              >
                <span className="step-number">
                  <Users size={16} />
                </span>

                <div>
                  <strong>User Management</strong>
                  <small>View workspace member count.</small>
                </div>

                <ArrowUpRight size={17} />
              </div>

              <div
                className="step-row"
                onClick={() => go('agents')}
                style={{ cursor: 'pointer' }}
              >
                <span className="step-number">
                  <Bot size={16} />
                </span>

                <div>
                  <strong>Manage AI Agents</strong>
                  <small>Open your seven-agent team.</small>
                </div>

                <ArrowUpRight size={17} />
              </div>

              <div
                className="step-row"
                onClick={() => go('meetings')}
                style={{ cursor: 'pointer' }}
              >
                <span className="step-number">
                  <Activity size={16} />
                </span>

                <div>
                  <strong>Agent Meetings</strong>
                  <small>Open the meeting workspace.</small>
                </div>

                <ArrowUpRight size={17} />
              </div>
            </section>

            <footer className="page-footer">
              <span>
                HAREX AI <b>·</b> PRIVATE OWNER WORKSPACE
              </span>

              <span>OWNER BUILD 0.2.0</span>
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}
