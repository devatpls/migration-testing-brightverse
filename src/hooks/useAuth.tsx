import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  first_name: string | null;
  last_name: string | null;
  date_of_birth: string | null;
  region: string | null;
  banned: boolean;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  isAdmin: boolean;
  isBanned: boolean;
  isLoading: boolean;
  isProfileLoaded: boolean;
  needsOnboarding: boolean;
  sendMagicLink: (email: string, username?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfileLocal: (updates: Partial<Profile>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileLoaded, setIsProfileLoaded] = useState(false);

  const fetchProfile = async (userId: string) => {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (profileError) {
        // Transient error — preserve previous profile state, do not null out
        console.warn('[useAuth] profile fetch error, preserving cache:', profileError.message);
      } else {
        // Only update when we got a definitive response (row or null)
        setProfile(profileData ? (profileData as Profile) : null);
        setIsProfileLoaded(true);
      }

      // Check admin role
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (!rolesError) {
        setIsAdmin(roles?.some((r) => r.role === 'admin') ?? false);
      }
    } catch (err) {
      // Network/exception — preserve existing profile, don't flip to null
      console.warn('[useAuth] fetchProfile exception, preserving cache:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  };

  const setProfileLocal = (updates: Partial<Profile>) => {
    setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    setIsProfileLoaded(true);
  };

  useEffect(() => {
    // Set up auth state listener first
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (event === 'SIGNED_OUT') {
          setProfile(null);
          setIsAdmin(false);
          setIsProfileLoaded(false);
          setIsLoading(false);
          return;
        }

        // Only fetch profile on meaningful auth changes — NOT on TOKEN_REFRESHED / USER_UPDATED.
        // This prevents re-fetch races on tab focus / hourly refresh that could overwrite a good profile.
        if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN') && session?.user) {
          fetchProfile(session.user.id);
        } else if (!session?.user) {
          setIsLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const sendMagicLink = async (email: string, _username?: string) => {
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('send-magic-link', {
        body: {
          email,
          redirectTo: `${window.location.origin}/tournaments`,
        },
      });

      if (invokeError) {
        return { error: new Error(invokeError.message || 'Failed to send magic link') };
      }

      if (data?.error) {
        return { error: new Error(data.error) };
      }

      return { error: null };
    } catch (err: any) {
      return { error: new Error(err.message || 'Failed to send magic link') };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
    setIsProfileLoaded(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      isAdmin,
      isBanned: profile?.banned === true,
      isLoading,
      isProfileLoaded,
      needsOnboarding: isProfileLoaded && !!user && !!profile && (!profile.first_name || !profile.region),
      sendMagicLink,
      signOut,
      refreshProfile,
      setProfileLocal,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
