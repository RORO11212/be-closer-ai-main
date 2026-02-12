import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAOcy0I1CG3LsPQzrsOaCdS0qbMiDQ7ci8",
  authDomain: "couple-conflict-coach.firebaseapp.com",
  projectId: "couple-conflict-coach",
  storageBucket: "couple-conflict-coach.firebasestorage.app",
  messagingSenderId: "899889206572",
  appId: "1:899889206572:web:b25d9e7b4db078c4d3c889",
  measurementId: "G-4ZWFRWJV6L",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: browserLocalPersistence,
});

export const db = getFirestore(app);

export default app;
