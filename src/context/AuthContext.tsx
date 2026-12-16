import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, BOOTSTRAP_ADMIN_EMAIL, googleProvider } from '../lib/firebase';
import {
  checkIsAdminInDb,
  createUserProfile,
  getUserProfile,
  updateOwnUserProfile,
  UserProfileDoc,
} from '../lib/firestoreService';

const PENDING_PROFILE_KEY = 'olymplatino_pending_profile_v1';

interface PendingProfilePayload {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfileDoc | null;
  isAdmin: boolean;
  needsEmailVerification: boolean;
  needsProfileCompletion: boolean;
  registerWithEmail: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  completeProfile: (input: {
    firstName: string;
    lastName: string;
    phone: string;
  }) => Promise<void>;
  saveProfileEdits: (input: {
    firstName: string;
    lastName: string;
    phone: string;
  }) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readPendingProfile(uid: string): PendingProfilePayload | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingProfilePayload;
    return parsed.uid === uid ? parsed : null;
  } catch {
    return null;
  }
}

function savePendingProfile(payload: PendingProfilePayload) {
  try {
    window.sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(payload));
  } catch {
    // sessionStorage unavailable
  }
}

function clearPendingProfile() {
  try {
    window.sessionStorage.removeItem(PENDING_PROFILE_KEY);
  } catch {
    // sessionStorage unavailable
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const hydrateUserData = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    if (!user.emailVerified) {
      setProfile(null);
      setIsAdmin(false);
      return;
    }

    const bootstrapped = user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
    const dbAdmin = bootstrapped ? true : await checkIsAdminInDb(user.uid);
    setIsAdmin(dbAdmin);

    let existingProfile = await getUserProfile(user.uid);
    if (!existingProfile) {
      const pending = readPendingProfile(user.uid);
      if (pending) {
        existingProfile = await createUserProfile(user.uid, {
          firstName: pending.firstName,
          lastName: pending.lastName,
          email: user.email || pending.email,
          phone: pending.phone,
        });
        clearPendingProfile();
      }
    }
    setProfile(existingProfile);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      try {
        await hydrateUserData(user);
      } catch (err) {
        console.error('Auth hydration error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [hydrateUserData]);

  const registerWithEmail = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      password: string;
    }) => {
      const cred = await createUserWithEmailAndPassword(
        auth,
        input.email.trim(),
        input.password,
      );
      await updateProfile(cred.user, {
        displayName: `${input.firstName.trim()} ${input.lastName.trim()}`,
      });
      savePendingProfile({
        uid: cred.user.uid,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
      });
      await sendEmailVerification(cred.user);
      setFirebaseUser(cred.user);
    },
    [],
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    setFirebaseUser(cred.user);
    await hydrateUserData(cred.user);
  }, [hydrateUserData]);

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(cred.user);
    await hydrateUserData(cred.user);
  }, [hydrateUserData]);

  const completeProfile = useCallback(
    async (input: { firstName: string; lastName: string; phone: string }) => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified) {
        throw new Error('Nejprve prosím ověřte svůj e-mail.');
      }
      const created = await createUserProfile(user.uid, {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: user.email || '',
        phone: input.phone.trim(),
      });
      clearPendingProfile();
      setProfile(created);
    },
    [],
  );

  const saveProfileEdits = useCallback(
    async (input: { firstName: string; lastName: string; phone: string }) => {
      const user = auth.currentUser;
      if (!user || !profile) return;
      await updateOwnUserProfile(user.uid, input);
      setProfile({
        ...profile,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: input.phone.trim(),
      });
    },
    [profile],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) return false;
    await user.reload();
    await user.getIdToken(true);
    const updatedUser = auth.currentUser;
    if (updatedUser && updatedUser.emailVerified) {
      setFirebaseUser(updatedUser);
      await hydrateUserData(updatedUser);
      return true;
    }
    return false;
  }, [hydrateUserData]);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    setFirebaseUser(null);
  }, []);

  const needsEmailVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);
  const needsProfileCompletion = Boolean(
    firebaseUser && firebaseUser.emailVerified && !profile,
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        isAdmin,
        needsEmailVerification,
        needsProfileCompletion,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        completeProfile,
        saveProfileEdits,
        resendVerificationEmail,
        refreshVerificationStatus,
        sendPasswordReset,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
