import { create } from 'zustand';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  deleteUser,
  User,
} from 'firebase/auth';
import { doc, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { getUser, upsertUser, deleteSessionsByUser } from '../firestore';
import type { UserDoc, Language } from '../firestore/schema';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  language: Language;
  onboardingCompleted: boolean;
  subscriptionStatus: string;
  createdAt: string;
}

function userDocToProfile(uid: string, d: UserDoc): UserProfile {
  return {
    uid,
    email: d.email,
    displayName: d.displayName || d.email.split('@')[0] || 'User',
    language: d.language,
    onboardingCompleted: d.onboardingCompleted,
    subscriptionStatus: d.subscription?.status || 'free',
    createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : new Date().toISOString(),
  };
}

interface AuthState {
  user: UserProfile | null;
  firebaseUser: User | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  justSignedUp: boolean;
  signUp: (email: string, password: string, name: string, language: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateSubscription: (status: string) => void;
  clearError: () => void;
  clearJustSignedUp: () => void;
  refreshUser: () => Promise<void>;
  initializeAuth: () => () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  firebaseUser: null,
  isLoading: false,
  isInitialized: false,
  error: null,
  justSignedUp: false,

  clearError: () => set({ error: null }),
  clearJustSignedUp: () => set({ justSignedUp: false }),

  refreshUser: async () => {
    const { firebaseUser } = get();
    if (!firebaseUser) return;
    const userDoc = await getUser(firebaseUser.uid);
    if (userDoc) {
      set({ user: userDocToProfile(firebaseUser.uid, userDoc) });
    }
  },

  initializeAuth: () => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          let userDoc = await getUser(firebaseUser.uid);
          if (!userDoc) {
            await upsertUser(firebaseUser.uid, {
              email: firebaseUser.email || '',
              displayName: firebaseUser.email?.split('@')[0] || 'User',
              language: 'en',
              onboardingCompleted: false,
            });
            userDoc = await getUser(firebaseUser.uid);
          }
          if (userDoc) {
            set({ user: userDocToProfile(firebaseUser.uid, userDoc), firebaseUser, isInitialized: true, isLoading: false });
          } else {
            set({ user: null, firebaseUser: null, isInitialized: true, isLoading: false });
          }
        } catch {
          set({ user: null, firebaseUser: null, isInitialized: true, isLoading: false });
        }
      } else {
        set({ user: null, firebaseUser: null, isInitialized: true, isLoading: false });
      }
    });
    return unsubscribe;
  },

  signUp: async (email: string, password: string, name: string, language: string) => {
    set({ isLoading: true, error: null });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await upsertUser(cred.user.uid, {
        email,
        displayName: name,
        language: language as Language,
        onboardingCompleted: false,
      });
      const userDoc = await getUser(cred.user.uid);
      if (userDoc) {
        set({ user: userDocToProfile(cred.user.uid, userDoc), firebaseUser: cred.user, isLoading: false, justSignedUp: true });
      }
    } catch (err: any) {
      const msg = getFirebaseErrorMessage(err.code);
      set({ isLoading: false, error: msg });
      throw new Error(msg);
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      let userDoc = await getUser(cred.user.uid);
      if (!userDoc) {
        await upsertUser(cred.user.uid, {
          email: cred.user.email || '',
          displayName: cred.user.email?.split('@')[0] || 'User',
          language: 'en',
          onboardingCompleted: false,
        });
        userDoc = await getUser(cred.user.uid);
      }
      if (userDoc) {
        set({ user: userDocToProfile(cred.user.uid, userDoc), firebaseUser: cred.user, isLoading: false });
      }
    } catch (err: any) {
      const msg = getFirebaseErrorMessage(err.code);
      set({ isLoading: false, error: msg });
      throw new Error(msg);
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await signOut(auth);
      set({ user: null, firebaseUser: null, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  resetPassword: async (email: string) => {
    set({ isLoading: true, error: null });
    try {
      await sendPasswordResetEmail(auth, email);
      set({ isLoading: false });
    } catch (err: any) {
      const msg = getFirebaseErrorMessage(err.code);
      set({ isLoading: false, error: msg });
      throw new Error(msg);
    }
  },

  deleteAccount: async () => {
    const { firebaseUser } = get();
    if (!firebaseUser) return;
    set({ isLoading: true });
    try {
      await deleteSessionsByUser(firebaseUser.uid);
      await deleteDoc(doc(db, 'couples', firebaseUser.uid));
      await deleteDoc(doc(db, 'users', firebaseUser.uid));
      await deleteUser(firebaseUser);
      set({ user: null, firebaseUser: null, isLoading: false });
    } catch (err: any) {
      const msg = getFirebaseErrorMessage(err.code);
      set({ isLoading: false, error: msg });
      throw new Error(msg);
    }
  },

  updateSubscription: async (status: string) => {
    const { user } = get();
    if (!user) return;
    try {
      await upsertUser(user.uid, {
        subscription: { status: status as any },
      } as any);
      set({ user: { ...user, subscriptionStatus: status } });
    } catch {
      set({ user: { ...user, subscriptionStatus: status } });
    }
  },
}));

function getFirebaseErrorMessage(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Try logging in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please try again.';
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection.';
    case 'auth/requires-recent-login':
      return 'Please log out and log in again before deleting your account.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
