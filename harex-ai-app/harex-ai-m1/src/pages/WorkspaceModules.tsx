
import { useEffect, useState } from 'react';
import {
  Activity, Users, ListTodo, Globe2, FileText,
  Code2, BriefcaseBusiness, CalendarDays, Settings,
  ShieldCheck, RefreshCw, Save, LockKeyhole, UserRound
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
  settings: { title: 'Workspace Settings', subtitle: 'Manage your profile and account security.', icon: Settings },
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

  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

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

      if (page === 'settings') {
        const { data: authData, error: authError } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !authData.user) {
          setProfileError(authError?.message || 'Please sign in again.');
          setLoading(false);
          return;
        }

        const user = authData.user;
        setUserId(user.id);
        setEmail(user.email ?? '');

        const { data, error: fetchError } = await supabase
          .from('profiles')
          .select('id,email,display_name,role')
          .eq('id', user.id)
          .single();

        if (!active) return;

        if (fetchError) {
          setProfileError(fetchError.message);
        } else {
          setDisplayName(data.display_name ?? '');
          setRole(data.role ?? 'member');
          setEmail(data.email ?? user.email ?? '');
          setProfileError('');
        }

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
    return () => { active = false; };
  }, [page, refresh]);

  async function saveProfile() {
    if (!supabase || !userId) return;

    setSavingProfile(true);
    setProfileError('');
    setProfileMessage('');

    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim() })
      .eq('id', userId);

    if (error) {
      setProfileError(error.message);
    } else {
      setProfileMessage('Profile updated successfully.');
    }

    setSavingProfile(false);
  }

  async function changePassword() {
    if (!supabase) return;

    setPasswordError('');
    setPasswordMessage('');

    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setChangingPassword(true);

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setPasswordError(error.message);
    } else {
      setPasswordMessage('Password changed successfully.');
      setPassword('');
      setConfirmPassword('');
    }

    setChangingPassword(false);
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px',
    borderRadius: 9,
    border: '1px solid var(--border, #303746)',
    background: 'var(--surface, #111827)',
    color: 'inherit',
    boxSizing: 'border-box',
    fontSize: 14,
  };

  if (page === 'settings') {
    return (
      <div className="dashboard-content">
        <section className="welcome-row">
          <div>
            <div className="eyebrow">
              <span className="live-pulse" /> HAREX OWNER WORKSPACE
            </div>
            <h1>Workspace Settings<span>.</span></h1>
            <p>Manage your profile and account security.</p>
          </div>
          <button className="hero-button" onClick={() => setRefresh(v => v + 1)}>
            <RefreshCw size={15} /> Refresh
          </button>
        </section>

        {loading ? (
          <section className="panel" style={{ marginTop: 24 }}>
            <div className="empty-state">Loading account settings...</div>
          </section>
        ) : (
          <div style={{ display: 'grid', gap: 18, marginTop: 24 }}>
            <section className="panel quick-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PERSONAL INFORMATION</span>
                  <h3><UserRound size={19} /> Profile Settings</h3>
                </div>
              </div>

              <label>Display Name</label>
              <input
                style={inputStyle}
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Enter your display name"
              />

              <label>Email Address</label>
              <input style={inputStyle} value={email} readOnly />

              <label>Workspace Role</label>
              <input style={inputStyle} value={role.toUpperCase()} readOnly />

              {profileError && <div className="notice warning">{profileError}</div>}
              {profileMessage && <div className="notice">{profileMessage}</div>}

              <button
                className="hero-button"
                onClick={saveProfile}
                disabled={savingProfile || !userId}
              >
                <Save size={15} />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </section>

            <section className="panel quick-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">ACCOUNT PROTECTION</span>
                  <h3><LockKeyhole size={19} /> Change Password</h3>
                </div>
              </div>

              <label>New Password</label>
              <input
                style={inputStyle}
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
              />

              <label>Confirm New Password</label>
              <input
                style={inputStyle}
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
              />

              <small className="subtle-pill">Use at least 8 characters.</small>

              {passwordError && <div className="notice warning">{passwordError}</div>}
              {passwordMessage && <div className="notice">{passwordMessage}</div>}

              <button
                className="hero-button"
                onClick={changePassword}
                disabled={changingPassword || !password || !confirmPassword}
              >
                <ShieldCheck size={15} />
                {changingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </section>

            <section className="panel quick-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">SESSION INFORMATION</span>
                  <h3><ShieldCheck size={19} /> Account Security</h3>
                </div>
              </div>
              <div className="step-row">
                <span className="step-number"><ShieldCheck size={15} /></span>
                <div>
                  <strong>Authenticated Account</strong>
                  <small>{email}</small>
                </div>
              </div>
              <div className="step-row">
                <span className="step-number"><Activity size={15} /></span>
                <div>
                  <strong>Workspace Access</strong>
                  <small>{role.toUpperCase()} · Signed-in session</small>
                </div>
              </div>
              <p className="subtle-pill">
                Your password is managed securely by Supabase Authentication.
              </p>
            </section>
          </div>
        )}
      </div>
    );
  }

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
        <button className="hero-button" onClick={() => setRefresh(v => v + 1)}>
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
              This module still needs its own configuration and database workflow.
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
            {rows.map(row => (
              <div className="step-row" key={row.id}>
                <span className="step-number"><Activity size={15} /></span>
                <div style={{ minWidth: 0 }}>
                  <strong>
                    {row.title ?? row.objective ?? row.email ??
                      row.action ?? row.provider ?? row.id}
                  </strong>
                  <small>
                    {row.status ?? row.role ?? row.display_name ??
                      row.resource_type ?? 'Workspace record'}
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
