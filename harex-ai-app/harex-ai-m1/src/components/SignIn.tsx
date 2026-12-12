
import { useState } from 'react';
import {
  ArrowUpRight, Fingerprint, LockKeyhole, Mail,
  ShieldCheck, Sparkles, Eye, EyeOff, KeyRound
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type Props = { onSignedIn: () => void };

export default function SignIn({ onSignedIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'owner' | 'user'>('owner');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setError('Supabase is not configured. Please contact the administrator.');
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError) throw authError;

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (profileError) throw profileError;

      const isAdmin = profile?.role === 'owner' || profile?.role === 'admin';

      if (role === 'owner' && !isAdmin) {
        await supabase.auth.signOut();
        throw new Error('Admin access denied. Select User Login instead.');
      }

      if (role === 'user' && isAdmin) {
        await supabase.auth.signOut();
        throw new Error('This is an Admin account. Select Admin Login.');
      }

      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  async function forgotPassword() {
    if (!supabase || !email.trim()) {
      setError('Enter your email address first.');
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: `${window.location.origin}/` }
    );

    setBusy(false);

    if (resetError) setError(resetError.message);
    else setMessage('Password reset instructions have been sent to your email.');
  }

  return (
    <main className="auth-shell">
      <div className="auth-glow" />

      <section className="auth-card">
        <div className="brand-mark"><span>H</span><i /></div>

        <div className="eyebrow">
          <Sparkles size={13} /> PERSONAL AI WORKFORCE
        </div>

        <h1>HAREX <em>AI</em></h1>
        <p className="auth-subtitle">
          Your command center for intelligent work.
        </p>

        <div className="auth-rule" />

        <h2>Welcome back</h2>
        <p className="muted">Sign in to access your private workspace.</p>

        <div className="login-role-switch">
          <button
            type="button"
            className={role === 'owner' ? 'selected' : ''}
            onClick={() => { setRole('owner'); setError(''); }}
          >
            <ShieldCheck size={17} /> Admin Login
          </button>

          <button
            type="button"
            className={role === 'user' ? 'selected' : ''}
            onClick={() => { setRole('user'); setError(''); }}
          >
            <Fingerprint size={17} /> User Login
          </button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label>Email address</label>

          <div className="field">
            <Mail size={17} />
            <input
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <label>Password</label>

          <div className="field">
            <LockKeyhole size={17} />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          {error && <div className="error-text">{error}</div>}
          {message && <div className="success-text">{message}</div>}

          <button
            className="primary-button"
            type="submit"
            disabled={busy}
          >
            {busy ? 'Signing in…' : 'Enter workspace'}
            <ArrowUpRight size={17} />
          </button>
        </form>

        <button
          type="button"
          className="forgot-password"
          onClick={forgotPassword}
          disabled={busy}
        >
          <KeyRound size={14} /> Forgot password?
        </button>

        <div className="auth-security">
          <ShieldCheck size={15} />
          <span>Private workspace · Encrypted connection</span>
          <Fingerprint size={16} />
        </div>
      </section>

      <div className="auth-footer">
        HAREX AI <span>•</span> BUILT FOR WHAT'S NEXT
      </div>
    </main>
  );
}
