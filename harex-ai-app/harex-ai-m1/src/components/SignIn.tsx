import { useState } from 'react';
import { ArrowUpRight, Fingerprint, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Props = { onSignedIn: () => void };

export default function SignIn({ onSignedIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError('');
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (authError) setError(authError.message);
    else onSignedIn();
  }

  return <main className="auth-shell">
    <div className="auth-glow" />
    <section className="auth-card">
      <div className="brand-mark"><span>H</span><i /></div>
      <div className="eyebrow"><Sparkles size={13} /> PERSONAL AI WORKFORCE</div>
      <h1>HAREX <em>AI</em></h1>
      <p className="auth-subtitle">Your command center for intelligent work.</p>
      <div className="auth-rule" />
      <h2>Welcome back</h2>
      <p className="muted">Sign in to access your private workspace.</p>
      <form onSubmit={submit} className="auth-form">
        <label>Email address</label>
        <div className="field"><Mail size={17} /><input type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required /></div>
        <label>Password</label>
        <div className="field"><LockKeyhole size={17} /><input type="password" autoComplete="current-password" placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} /></div>
        {error && <div className="error-text">{error}</div>}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Enter workspace'} <ArrowUpRight size={17} /></button>
      </form>
      <div className="auth-security"><ShieldCheck size={15} /><span>Private workspace · Encrypted connection</span><Fingerprint size={16} /></div>
    </section>
    <div className="auth-footer">HAREX AI <span>•</span> BUILT FOR WHAT'S NEXT</div>
  </main>;
}
