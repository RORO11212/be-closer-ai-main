import admin from "firebase-admin";

let initialized = false;

export function getFirebaseAdmin(): admin.app.App {
  if (!initialized) {
    const projectId = process.env.FIREBASE_PROJECT_ID;

    if (!projectId) {
      console.warn("FIREBASE_PROJECT_ID not set — Firebase Admin will use default project discovery");
    }

    if (admin.apps.length === 0) {
      admin.initializeApp({
        projectId: projectId || undefined,
      });
    }

    initialized = true;
  }

  return admin.app();
}

export async function verifyFirebaseToken(idToken: string): Promise<admin.auth.DecodedIdToken | null> {
  try {
    const app = getFirebaseAdmin();
    const decoded = await app.auth().verifyIdToken(idToken);
    return decoded;
  } catch (err: any) {
    console.error("Firebase token verification failed:", err.code || err.message);
    return null;
  }
}

export async function getFirestoreSubscription(uid: string): Promise<{
  isPremium: boolean;
  trialUsed: boolean;
  planType: string;
  expiresAt: Date | null;
  platform: string | null;
  status: string;
} | null> {
  try {
    const app = getFirebaseAdmin();
    const firestore = app.firestore();
    const userDoc = await firestore.collection("users").doc(uid).get();

    if (!userDoc.exists) return null;

    const data = userDoc.data();
    const sub = data?.subscription || {};

    const expiresAt = sub.expiresAt?.toDate?.() || null;
    const now = new Date();

    const isExpired = expiresAt ? expiresAt < now : false;
    const status = sub.status || "free";
    const isPremium = status === "premium" && !isExpired;

    return {
      isPremium,
      trialUsed: sub.trialUsed || false,
      planType: sub.planType || "free",
      expiresAt,
      platform: sub.platform || null,
      status,
    };
  } catch (err) {
    console.error("Error fetching Firestore subscription:", err);
    return null;
  }
}
