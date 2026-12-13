
import { useState } from 'react';
import {
  ArrowUpRight, Fingerprint, LockKeyhole, Mail,
  ShieldCheck, Sparkles, Eye, EyeOff, KeyRound,
  Cpu, CheckCircle2
} from 'lucide-react';
import { supabase } from '../lib/supabase';

type Props = { onSignedIn: () => void };

export default function SignIn({ onSignedIn }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'owner' | 'user'>('owner');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabase) {
      setError('Supabase is not configured. Contact the administrator.');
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
    <main style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 15% 15%, #222c65 0%, transparent 40%), radial-gradient(ellipse at 85% 80%, #40205f 0%, transparent 38%), #080c19',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '32px 16px',
      position: 'relative',
      overflow: 'hidden',
      color: '#f5f6ff',
      fontFamily: 'Inter, system-ui, sans-serif',
      boxSizing: 'border-box',
    }}>

      <div style={{
        position: 'absolute',
        width: 320,
        height: 320,
        borderRadius: '50%',
        background: '#5555ff',
        filter: 'blur(150px)',
        opacity: 0.18,
        top: '-100px',
        left: '-100px',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: '50%',
        background: '#a34dff',
        filter: 'blur(150px)',
        opacity: 0.17,
        bottom: '-100px',
        right: '-80px',
        pointerEvents: 'none',
      }} />

      <section style={{
        width: '100%',
        maxWidth: 460,
        padding: '34px 30px',
        borderRadius: 25,
        background: 'linear-gradient(145deg, rgba(26,34,65,0.96), rgba(15,19,39,0.97))',
        border: '1px solid rgba(148,145,255,0.25)',
        boxShadow: '0 25px 90px rgba(0,0,0,0.5), 0 0 45px rgba(93,91,255,0.10)',
        position: 'relative',
        zIndex: 1,
        boxSizing: 'border-box',
      }}>

        <div style={{ textAlign: 'center', marginBottom: 25 }}>
          <div style={{
            width: 72,
            height: 72,
            borderRadius: 21,
            margin: '0 auto 17px',
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(135deg, #4778ff, #a34dff)',
            boxShadow: '0 0 35px rgba(112,100,255,0.4)',
            fontSize: 38,
            fontWeight: 950,
          }}>
            H
          </div>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            color: '#b6a6ff',
            fontSize: 10,
            letterSpacing: 2,
            fontWeight: 800,
          }}>
            <Sparkles size={13} /> PERSONAL AI WORKFORCE
          </div>

          <h1 style={{
            fontSize: 36,
            letterSpacing: 2,
            margin: '10px 0 5px',
            fontWeight: 900,
          }}>
            HAREX <span style={{
              background: 'linear-gradient(90deg, #77a5ff, #c28aff)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              color: 'transparent',
            }}>AI</span>
          </h1>

          <p style={{ color: '#aab5d6', fontSize: 13, margin: 0 }}>
            Your intelligent business command center.
          </p>
        </div>

        <div style={{
          height: 1,
          background: 'linear-gradient(90deg, transparent, #7774ff, #a56aff, transparent)',
          marginBottom: 25,
        }} />

        <h2 style={{ fontSize: 23, margin: '0 0 7px', fontWeight: 800 }}>
          Welcome back
        </h2>

        <p style={{ color: '#9ca9cb', fontSize: 13, margin: '0 0 22px' }}>
          Sign in to access your private workspace.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          marginBottom: 22,
        }}>
          <button
            type="button"
            onClick={() => { setRole('owner'); setError(''); }}
            style={{
              padding: 14,
              borderRadius: 13,
              background: role === 'owner'
                ? 'linear-gradient(135deg, #405fdb, #7652d5)'
                : 'rgba(255,255,255,0.035)',
              border: role === 'owner'
                ? '1px solid #8d9aff'
                : '1px solid rgba(255,255,255,0.10)',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            <ShieldCheck size={17} /> Admin Login
          </button>

          <button
            type="button"
            onClick={() => { setRole('user'); setError(''); }}
            style={{
              padding: 14,
              borderRadius: 13,
              background: role === 'user'
                ? 'linear-gradient(135deg, #405fdb, #7652d5)'
                : 'rgba(255,255,255,0.035)',
              border: role === 'user'
                ? '1px solid #8d9aff'
                : '1px solid rgba(255,255,255,0.10)',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            <Fingerprint size={17} /> User Login
          </button>
        </div>

        <form onSubmit={submit}>
          <label style={{
            display: 'block',
            color: '#dce2fa',
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 8,
          }}>
            Email Address
          </label>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            padding: '0 14px',
            borderRadius: 12,
            background: 'rgba(5,10,25,0.55)',
            border: '1px solid rgba(143,157,215,0.22)',
            marginBottom: 18,
          }}>
            <Mail size={17} color="#9c9eff" />
            <input
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '15px 0',
                background: 'transparent',
                border: 0,
                outline: 0,
                color: '#fff',
                fontSize: 13,
              }}
            />
          </div>

          <label style={{
            display: 'block',
            color: '#dce2fa',
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 8,
          }}>
            Password
          </label>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            padding: '0 14px',
            borderRadius: 12,
            background: 'rgba(5,10,25,0.55)',
            border: '1px solid rgba(143,157,215,0.22)',
            marginBottom: 13,
          }}>
            <LockKeyhole size={17} color="#9c9eff" />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
              style={{
                width: '100%',
                padding: '15px 0',
                background: 'transparent',
                border: 0,
                outline: 0,
                color: '#fff',
                fontSize: 13,
              }}
            />

            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label="Toggle password visibility"
              style={{
                border: 0,
                background: 'transparent',
                color: '#a9b5dd',
                cursor: 'pointer',
              }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            margin: '14px 0 20px',
            gap: 8,
          }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 11,
              color: '#b7c1df',
              cursor: 'pointer',
            }}>
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={e => setRememberEmail(e.target.checked)}
              />
              Remember email
            </label>

            <button
              type="button"
              onClick={forgotPassword}
              disabled={busy}
              style={{
                background: 'transparent',
                border: 0,
                color: '#b8a1ff',
                fontSize: 11,
                cursor: 'pointer',
                display: 'flex',
                gap: 5,
                alignItems: 'center',
              }}
            >
              <KeyRound size={13} /> Forgot password?
            </button>
          </div>

          {error && (
            <div style={{
              background: 'rgba(255,65,95,0.10)',
              border: '1px solid rgba(255,90,120,0.35)',
              color: '#ff9eae',
              borderRadius: 10,
              padding: 12,
              fontSize: 12,
              marginBottom: 14,
            }}>
              {error}
            </div>
          )}

          {message && (
            <div style={{
              background: 'rgba(45,190,130,0.10)',
              border: '1px solid rgba(45,190,130,0.3)',
              color: '#8de5ba',
              borderRadius: 10,
              padding: 12,
              fontSize: 12,
              marginBottom: 14,
            }}>
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            style={{
              width: '100%',
              padding: 16,
              borderRadius: 12,
              border: 0,
              background: busy
                ? '#555d91'
                : 'linear-gradient(100deg, #4778ff, #8a55ec)',
              color: '#fff',
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: 0.4,
              cursor: busy ? 'wait' : 'pointer',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 9px 28px rgba(85,93,255,0.25)',
            }}
          >
            {busy ? 'Signing in...' : 'Enter Workspace'}
            {!busy && <ArrowUpRight size={18} />}
          </button>
        </form>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 8,
          marginTop: 23,
          color: '#92a4cc',
          fontSize: 10,
        }}>
          <CheckCircle2 size={14} color="#72d9b0" />
          Secure authentication powered by Supabase
          <Cpu size={15} color="#a998ff" />
        </div>
      </section>

      <footer style={{
        textAlign: 'center',
        marginTop: 23,
        color: '#8390b6',
        fontSize: 10,
        letterSpacing: 1.5,
        lineHeight: 1.8,
        position: 'relative',
        zIndex: 1,
      }}>
        HAREX AI · BUILT FOR WHAT'S NEXT
        <div style={{
          color: '#c1adff',
          fontWeight: 800,
          fontSize: 13,
          letterSpacing: 2,
          marginTop: 5,
        }}>
          CREATED BY HASSAN
        </div>
        <div>© 2026 HAREX AI. ALL RIGHTS RESERVED.</div>
      </footer>
    </main>
  );
}
