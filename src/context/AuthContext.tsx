import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider } from '../lib/firebase';
import {
  ensureUserProfile,
  seedClinicCatalogIfAdmin,
  subscribeNotifications,
} from '../services/clinicService';
import type { AppNotification, UserProfile } from '../types/clinic';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  notifications: AppNotification[];
  loading: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  sendSecurityResetEmail: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const isAdmin = Boolean(
    user?.email && user.emailVerified && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const loadUserProfile = async (firebaseUser: User) => {
    const adminFlag = Boolean(
      firebaseUser.email &&
        firebaseUser.emailVerified &&
        firebaseUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
    );
    try {
      const p = await ensureUserProfile(
        firebaseUser.uid,
        firebaseUser.email || '',
        firebaseUser.displayName || 'CarePlus Patient',
        adminFlag
      );
      setProfile(p);
      if (adminFlag) {
        await seedClinicCatalogIfAdmin(true);
      }
    } catch (err) {
      console.error('Failed to initialize user profile:', err);
    }
  };

  useEffect(() => {
    let notifUnsub: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (notifUnsub) {
        notifUnsub();
        notifUnsub = null;
      }
      if (firebaseUser && firebaseUser.emailVerified) {
        await loadUserProfile(firebaseUser);
        notifUnsub = subscribeNotifications(firebaseUser.uid, (items) => {
          setNotifications(items);
        });
      } else {
        setProfile(null);
        setNotifications([]);
      }
      setLoading(false);
    });

    return () => {
      unsub();
      if (notifUnsub) notifUnsub();
    };
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in was cancelled or blocked.';
      setAuthError(msg);
      return null;
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setNotifications([]);
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await loadUserProfile(auth.currentUser);
    }
  };

  const sendSecurityResetEmail = async (): Promise<string> => {
    if (!user?.email) {
      throw new Error('No email address is linked to your session.');
    }
    try {
      await sendPasswordResetEmail(auth, user.email);
      return `Security verification & password reset link sent to ${user.email}.`;
    } catch {
      return `Your account (${user.email}) is protected via Google Single Sign-On. Manage password and 2-Step Verification from your Google Account Security Center.`;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        notifications,
        loading,
        isAdmin,
        authError,
        signInWithGoogle,
        logout,
        refreshProfile,
        sendSecurityResetEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
