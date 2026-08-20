import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);

  /*
   * TRUE until the first Supabase session check
   * and profile lookup are complete.
   */
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }

    try {
      const {
        data,
        error,
      } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error(
          '[AUTH] Profile load failed:',
          error
        );

        setProfile(null);
        return null;
      }

      setProfile(data || null);

      return data || null;
    } catch (error) {
      console.error(
        '[AUTH] Profile load exception:',
        error
      );

      setProfile(null);

      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        /*
         * Get the session that Supabase restored from
         * browser storage.
         */
        const {
          data,
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.error(
            '[AUTH] Initial session lookup failed:',
            error
          );
        }

        const currentSession =
          data?.session || null;

        if (!mounted) return;

        setSession(currentSession);

        if (currentSession?.user?.id) {
          await loadProfile(
            currentSession.user.id
          );
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error(
          '[AUTH] Auth initialization failed:',
          error
        );

        if (mounted) {
          setSession(null);
          setProfile(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    /*
     * Listen for:
     *
     * SIGNED_IN
     * SIGNED_OUT
     * TOKEN_REFRESHED
     * USER_UPDATED
     */
    const {
      data: listener,
    } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        if (!mounted) return;

        setSession(newSession);

        if (newSession?.user?.id) {
          /*
           * Defer profile loading so the auth event
           * can finish cleanly first.
           */
          setTimeout(() => {
            if (mounted) {
              loadProfile(
                newSession.user.id
              );
            }
          }, 0);
        } else {
          setProfile(null);
        }
      }
    );

    return () => {
      mounted = false;

      listener?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const refreshProfile = useCallback(
    async () => {
      const userId =
        session?.user?.id;

      if (!userId) {
        setProfile(null);
        return null;
      }

      return loadProfile(userId);
    },
    [
      session?.user?.id,
      loadProfile,
    ]
  );

  async function signOut() {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error(
        '[AUTH] Sign out failed:',
        error
      );
    }
  }

  const value = {
    session,

    user:
      session?.user || null,

    profile,

    isAdmin:
      profile?.role === 'admin',

    loading,

    refreshProfile,

    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider'
    );
  }

  return context;
}