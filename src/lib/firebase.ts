import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

function getApp() {
  return getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
}

export function getDb() {
  return getFirestore(getApp());
}

export function getAuthInstance() {
  return getAuth(getApp());
}

export function getStorageInstance() {
  return getStorage(getApp());
}

// Convenience aliases for client components that initialize at runtime
export const db = typeof window !== "undefined" ? getDb() : (null as unknown as ReturnType<typeof getFirestore>);
export const auth = typeof window !== "undefined" ? getAuthInstance() : (null as unknown as ReturnType<typeof getAuth>);
export const storage = typeof window !== "undefined" ? getStorageInstance() : (null as unknown as ReturnType<typeof getStorage>);
