
import { useEffect, useState } from 'react';
import {
  Activity, Users, ListTodo, Globe2, FileText,
  Code2, BriefcaseBusiness, CalendarDays,
  Settings, ShieldCheck, RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type Props = { page: string };

const modules: Record<string, {
  title: string;
  subtitle: string;
  table?: string;
  icon: any;
}> = {
  tasks: { title: 'Task Manager', subtitle: 'Monitor your AI workforce tasks.', table: 'agent_tasks', icon: ListTodo },
  accounts: { title: 'Connected Accounts', subtitle: 'Monitor your connected platforms.', table: 'connected_accounts', icon: Globe2 },
  content: { title: 'Content Studio', subtitle: 'Manage your social content and drafts.', table: 'social_posts', icon: FileText },
  websites: { title: 'Websites & Code', subtitle: 'Your development workspace.', icon: Code2 },
  business: { title: 'Business Center', subtitle: 'Your business operations workspace.', icon: BriefcaseBusiness },
  calendar: { title: 'Calendar', subtitle: 'Plan your upcoming work.', icon: CalendarDays },
  settings: { title: 'Workspace Settings', subtitle: 'Manage your workspace preferences.', icon: Settings },
  security: { title: 'Security & Activity', subtitle: 'Review available workspace activity.', table: 'audit_logs', icon: ShieldCheck },
  users: { title: 'User Management', subtitle: 'Review your workspace profile.', table: 'profiles', icon: Users },
  approvals: { title: 'Approvals Center', subtitle: 'Review pending approval requests.', table: 'approvals', icon: ShieldCheck },
};

export default function WorkspaceModules({ page }: Props) {
  const config = modules[page] ?? modules.tasks;
  const Icon = config.icon;

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      if (!supabase) {
        setError('Supabase connection is unavailable.');
        setLoading(false);
        return;
      }

      if (!config.table) {
        setRows([]);
        setLoading(false);
        return;
      }

      const result = await (supabase as any)
        .from(config.table)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);

      if (!active) return;

      if (result.error) {
        setError(result.error.message);
        setRows([]);
      } else {
        setRows(result.data ?? []);
      }

      setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [page, refresh]);

  return (
    <div className="dashboard-content">
      <section className="welcome-row">
        <div>
          <div className="eyebrow">
            <span className="live-pulse" /> HAREX OWNER WORKSPACE
          </div>
          <h1>{config.title}<span>.</span></h1>
          <p>{config.subtitle}</p>
        </div>

        <button
          className="hero-button"
          onClick={() => setRefresh(v => v + 1)}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </section>

      <section className="panel quick-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <div>
            <span className="eyebrow">WORKSPACE MODULE</span>
            <h3><Icon size={19} /> {config.title}</h3>
          </div>
          <span className="subtle-pill">{rows.length} records</span>
        </div>

        {loading ? (
          <div className="empty-state">Loading workspace data...</div>
        ) : error ? (
          <div className="notice warning">{error}</div>
        ) : !config.table ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon size={22} /></div>
            <strong>{config.title} is ready for setup</strong>
            <p>
              This module needs its own configuration and database workflow.
              No data has been created yet.
            </p>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon size={22} /></div>
            <strong>No records found</strong>
            <p>New records will appear here when available.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {rows.map((row) => (
              <div className="step-row" key={row.id}>
                <span className="step-number">
                  <Activity size={15} />
                </span>

                <div style={{ minWidth: 0 }}>
                  <strong>
                    {row.title ??
                      row.objective ??
                      row.email ??
                      row.action ??
                      row.provider ??
                      row.id}
                  </strong>
                  <small>
                    {row.status ??
                      row.role ??
                      row.display_name ??
                      row.resource_type ??
                      'Workspace record'}
                    {row.created_at
                      ? ` · ${new Date(row.created_at).toLocaleString()}`
                      : ''}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
