import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAOcy0I1CG3LsPQzrsOaCdS0qbMiDQ7ci8",
  authDomain: "couple-conflict-coach.firebaseapp.com",
  projectId: "couple-conflict-coach",
  storageBucket: "couple-conflict-coach.firebasestorage.app",
  messagingSenderId: "899889206572",
  appId: "1:899889206572:web:b25d9e7b4db078c4d3c889",
  measurementId: "G-4ZWFRWJV6L",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
