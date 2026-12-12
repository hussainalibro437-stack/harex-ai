
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import SignIn from './components/SignIn';
import Dashboard from './pages/Dashboard';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type { Profile } from './types';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let alive = true;

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (alive) {
          setSession(nextSession);

          if (!nextSession) {
            setProfile(null);
            setLoading(false);
          }
        }
      }
    );

    void supabase.auth.getSession().then(({ data }) => {
      if (alive) {
        setSession(data.session);

        if (!data.session) {
          setLoading(false);
        }
      }
    });

    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let alive = true;

    async function loadProfile() {
      if (!supabase || !session?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setProfileError('');

      const { data, error } = await supabase
        .from('profiles')
        .select('id,email,display_name,role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!alive) return;

      if (error) {
        setProfileError(error.message);
      }

      setProfile(data as Profile | null);
      setLoading(false);
    }

    void loadProfile();

    return () => {
      alive = false;
    };
  }, [session]);

  if (!isSupabaseConfigured) {
    return (
      <main className="setup-screen">
        <div className="setup-box">
          <div className="mini-mark">H</div>
          <h1>HAREX <em>AI</em></h1>
          <h2>Connect your Supabase project</h2>
          <p>
            Copy <code>.env.example</code> to <code>.env</code> and add
            your Supabase URL and publishable/anon key.
          </p>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader-mark">H</div>
        <span>INITIALIZING HAREX AI</span>
      </div>
    );
  }

  if (!session) {
    return <SignIn onSignedIn={() => undefined} />;
  }

  if (profileError) {
    return (
      <div className="setup-screen">
        <div className="setup-box">
          <h2>Could not load your profile</h2>
          <p>{profileError}</p>
          <button
            className="primary-button"
            onClick={() => void supabase?.auth.signOut()}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="setup-screen">
        <div className="setup-box">
          <h2>Workspace profile not found</h2>
          <p>
            Run the HAREX AI database migration, then sign out and sign in again.
          </p>
          <button
            className="primary-button"
            onClick={() => void supabase?.auth.signOut()}
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <Dashboard
      profile={profile}
      onSignOut={() => void supabase?.auth.signOut()}
    />
  );
}
