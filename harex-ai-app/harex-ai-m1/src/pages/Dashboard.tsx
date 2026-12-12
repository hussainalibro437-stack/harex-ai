
import { useEffect, useState } from 'react';
import {
  Activity, ArrowUpRight, Bot, CheckCircle2, Clock3,
  Command, Globe2, ShieldCheck, Sparkles, Zap
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import CommandCenter from './CommandCenter';
import AgentTeam from './AgentTeam';
import AgentMeetings from './AgentMeetings';
import { supabase } from '../lib/supabase';
import type { DashboardCounts, Profile } from '../types';

const initialCounts: DashboardCounts = {
  agents: 0,
  tasks: 0,
  accounts: 0,
  approvals: 0,
};

export default function Dashboard({
  profile,
  onSignOut,
}: {
  profile: Profile;
  onSignOut: () => void;
}) {
  const [counts, setCounts] = useState(initialCounts);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(
    window.location.hash.replace('#', '') || 'overview'
  );

  useEffect(() => {
    const changePage = () => {
      setCurrentPage(window.location.hash.replace('#', '') || 'overview');
    };

    window.addEventListener('hashchange', changePage);
    return () => window.removeEventListener('hashchange', changePage);
  }, []);

  useEffect(() => {
    let alive = true;

    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }

      const [agents, tasks, accounts, approvals] = await Promise.all([
        supabase.from('agent_roles').select('id', { count: 'exact', head: true }),
        supabase.from('agent_tasks').select('id', { count: 'exact', head: true }).in('status', ['queued', 'running']),
        supabase.from('connected_accounts').select('id', { count: 'exact', head: true }).eq('status', 'connected'),
        supabase.from('approvals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      if (!alive) return;

      setCounts({
        agents: agents.count ?? 0,
        tasks: tasks.count ?? 0,
        accounts: accounts.count ?? 0,
        approvals: approvals.count ?? 0,
      });

      setLoading(false);
    }

    void load();
    return () => { alive = false; };
  }, []);

  const stats = [
    { label: 'AI AGENTS', value: counts.agents, note: 'Ready to be configured', icon: Bot },
    { label: 'ACTIVE TASKS', value: counts.tasks, note: 'Currently in progress', icon: Activity },
    { label: 'CONNECTED ACCOUNTS', value: counts.accounts, note: 'Secure integrations', icon: Globe2 },
    { label: 'PENDING APPROVALS', value: counts.approvals, note: 'Waiting for your review', icon: ShieldCheck },
  ];

  const pageTitle =
    currentPage === 'command' ? 'AI Command' :
    currentPage === 'agents' ? 'Agent Team' :
    currentPage === 'meetings' ? 'Agent Meetings' : 'Overview';

  return (
    <div className="app-shell">
      <Sidebar email={profile.email ?? 'owner'} onSignOut={onSignOut} />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            HAREX AI <span>/</span> <strong>{pageTitle}</strong>
          </div>

          <div className="top-actions">
            <div className="system-status"><i /> ALL SYSTEMS SECURE</div>
            <div className="top-avatar">
              {(profile.display_name ?? profile.email ?? 'H').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {currentPage === 'command' ? (
          <CommandCenter />
        ) : currentPage === 'agents' ? (
          <AgentTeam />
        ) : currentPage === 'meetings' ? (
          <AgentMeetings />
        ) : (
          <div className="dashboard-content">
            <section className="welcome-row">
              <div>
                <div className="eyebrow">
                  <span className="live-pulse" /> YOUR PRIVATE COMMAND CENTER
                </div>
                <h1>Good to have you back<span>.</span></h1>
                <p>Here's what's happening across your digital workforce.</p>
              </div>
              <div className="date-chip">
                <Clock3 size={15} /> YOUR WORKSPACE
              </div>
            </section>

            {profile.role !== 'owner' && (
              <div className="notice warning">
                Your account is authenticated but is not yet assigned the owner role.
              </div>
            )}

            <section className="stat-grid">
              {stats.map(({ label, value, note, icon: Icon }) => (
                <article className="stat-card" key={label}>
                  <div className="stat-top">
                    <span>{label}</span>
                    <Icon size={17} />
                  </div>
                  <div className="stat-value">
                    {loading ? '—' : value.toString().padStart(2, '0')}
                  </div>
                  <div className="stat-note">
                    <span className="tiny-dot" />{note}
                  </div>
                </article>
              ))}
            </section>

            <section className="hero-panel">
              <div className="hero-copy">
                <div className="hero-tag">
                  <Sparkles size={13} /> HAREX INTELLIGENCE
                </div>
                <h2>Your digital workforce.<br /><span>One command away.</span></h2>
                <p>
                  Bring your agents together to research, create, build and manage your work.
                  Your approval stays in control.
                </p>
                <button className="hero-button" onClick={() => {
                  window.location.hash = 'command';
                }}>
                  Explore AI Command <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="orb-scene">
                <div className="orb-ring ring-one" />
                <div className="orb-ring ring-two" />
                <div className="orb-ring ring-three" />
                <div className="orb-core"><Command size={34} /></div>
                <div className="orbit-label label-a"><Zap size={13} /> THINK</div>
                <div className="orbit-label label-b"><Bot size={13} /> BUILD</div>
                <div className="orbit-label label-c"><CheckCircle2 size={13} /> DELIVER</div>
              </div>
            </section>

            <section className="lower-grid">
              <article className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">LIVE FEED</span>
                    <h3>Recent activity</h3>
                  </div>
                  <span className="subtle-pill">Coming online</span>
                </div>
                <div className="empty-state">
                  <div className="empty-icon"><Activity size={20} /></div>
                  <strong>Your activity feed is ready</strong>
                  <p>Agent runs, tasks and account events will appear here as modules are connected.</p>
                </div>
              </article>

              <article className="panel quick-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">GET STARTED</span>
                    <h3>Next steps</h3>
                  </div>
                </div>
                <div className="step-row">
                  <span className="step-number">01</span>
                  <div>
                    <strong>Secure your owner account</strong>
                    <small>Verify owner access in Supabase.</small>
                  </div>
                  <CheckCircle2 size={17} className="step-check" />
                </div>
                <div className="step-row">
                  <span className="step-number">02</span>
                  <div>
                    <strong>Connect your first AI provider</strong>
                    <small>Coming in the AI engine milestone.</small>
                  </div>
                  <span className="step-soon">NEXT</span>
                </div>
                <div className="step-row">
                  <span className="step-number">03</span>
                  <div>
                    <strong>Bring your agents online</strong>
                    <small>Configure your digital team.</small>
                  </div>
                  <span className="step-soon">SOON</span>
                </div>
              </article>
            </section>

            <footer className="page-footer">
              <span>HAREX AI <b>·</b> PRIVATE WORKSPACE</span>
              <span>FOUNDATION BUILD 0.1.0</span>
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}
