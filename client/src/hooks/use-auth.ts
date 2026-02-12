import { useState, useEffect, useCallback } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  deleteUser,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  language: string;
  subscriptionStatus: string;
  createdAt: string;
}

let cachedProfile: UserProfile | null = null;
let cachedFirebaseUser: User | null = null;
let listeners: Array<() => void> = [];
let authReady = false;

function notify() {
  listeners.forEach((l) => l());
}

function saveProfileLocal(profile: UserProfile) {
  try {
    localStorage.setItem(`profile_${profile.uid}`, JSON.stringify(profile));
  } catch {}
}

function loadProfileLocal(uid: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(`profile_${uid}`);
    if (raw) return JSON.parse(raw) as UserProfile;
  } catch {}
  return null;
}

function buildProfile(user: User): UserProfile {
  return {
    uid: user.uid,
    email: user.email || "",
    name: user.displayName || user.email?.split("@")[0] || "User",
    language: "en",
    subscriptionStatus: "free",
    createdAt: new Date().toISOString(),
  };
}

let initDone = false;
let actionInProgress = false;

function initAuth() {
  if (initDone) return;
  initDone = true;
  onAuthStateChanged(auth, (firebaseUser) => {
    if (actionInProgress) return;
    if (firebaseUser) {
      if (cachedFirebaseUser?.uid === firebaseUser.uid && cachedProfile) {
        cachedFirebaseUser = firebaseUser;
      } else {
        const local = loadProfileLocal(firebaseUser.uid);
        cachedProfile = local || buildProfile(firebaseUser);
        cachedFirebaseUser = firebaseUser;
      }
    } else {
      cachedProfile = null;
      cachedFirebaseUser = null;
    }
    authReady = true;
    notify();
  });
}

initAuth();

export function useAuth() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  const signUpFn = useCallback(
    async (email: string, password: string, name: string) => {
      actionInProgress = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name }).catch(() => {});
        const profile: UserProfile = {
          uid: cred.user.uid,
          email: cred.user.email || email,
          name,
          language: "en",
          subscriptionStatus: "free",
          createdAt: new Date().toISOString(),
        };
        saveProfileLocal(profile);
        cachedProfile = profile;
        cachedFirebaseUser = cred.user;
        authReady = true;
        notify();
      } finally {
        actionInProgress = false;
      }
    },
    []
  );

  const loginFn = useCallback(async (email: string, password: string) => {
    actionInProgress = true;
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const local = loadProfileLocal(cred.user.uid);
      const profile = local || buildProfile(cred.user);
      saveProfileLocal(profile);
      cachedProfile = profile;
      cachedFirebaseUser = cred.user;
      authReady = true;
      notify();
    } finally {
      actionInProgress = false;
    }
  }, []);

  const logoutFn = useCallback(async () => {
    await signOut(auth);
    cachedProfile = null;
    cachedFirebaseUser = null;
    notify();
  }, []);

  const resetPasswordFn = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const deleteAccountFn = useCallback(async () => {
    if (!cachedFirebaseUser) return;
    const uid = cachedFirebaseUser.uid;
    await deleteUser(cachedFirebaseUser);
    try { localStorage.removeItem(`profile_${uid}`); } catch {}
    cachedProfile = null;
    cachedFirebaseUser = null;
    notify();
  }, []);

  return {
    user: cachedProfile,
    firebaseUser: cachedFirebaseUser,
    isLoading: !authReady,
    signUp: signUpFn,
    login: loginFn,
    logout: logoutFn,
    resetPassword: resetPasswordFn,
    deleteAccount: deleteAccountFn,
  };
}

export function getFirebaseErrorMessage(code: string): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Try logging in instead.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/user-not-found":
      return "No account found with this email.";
    case "auth/wrong-password":
      return "Incorrect password. Please try again.";
    case "auth/invalid-credential":
      return "Invalid email or password. Please try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/network-request-failed":
      return "Network error. Please check your connection.";
    case "auth/requires-recent-login":
      return "Please log out and log in again before deleting your account.";
    default:
      return "Something went wrong. Please try again.";
  }
}
