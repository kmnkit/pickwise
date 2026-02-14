import {
  signInAnonymously,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  linkWithPopup,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { getAuthInstance, getDb } from "./firebase";
import type { User } from "@/types";

const googleProvider = new GoogleAuthProvider();

export async function signInAsAnonymous() {
  const result = await signInAnonymously(getAuthInstance());
  return result.user;
}

export async function signInWithGoogle() {
  const currentUser = getAuthInstance().currentUser;

  // If anonymous user, link with Google account
  if (currentUser?.isAnonymous) {
    try {
      const result = await linkWithPopup(currentUser, googleProvider);
      await createOrUpdateUserDoc(result.user);
      return result.user;
    } catch (error: unknown) {
      const firebaseError = error as { code?: string };
      // If account already exists, sign in directly
      if (firebaseError.code === "auth/credential-already-in-use") {
        const result = await signInWithPopup(getAuthInstance(), googleProvider);
        await createOrUpdateUserDoc(result.user);
        return result.user;
      }
      throw error;
    }
  }

  const result = await signInWithPopup(getAuthInstance(), googleProvider);
  await createOrUpdateUserDoc(result.user);
  return result.user;
}

export async function signOut() {
  await firebaseSignOut(getAuthInstance());
}

async function createOrUpdateUserDoc(firebaseUser: import("firebase/auth").User) {
  const userRef = doc(getDb(), "users", firebaseUser.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const userData: Omit<User, "id"> = {
      displayName: firebaseUser.displayName || "Anonymous",
      photoUrl: firebaseUser.photoURL || "",
      authProvider: firebaseUser.isAnonymous ? "anonymous" : "google",
      recommendCount: 0,
      verifiedCount: 0,
      createdAt: serverTimestamp() as never,
    };
    await setDoc(userRef, userData);
  } else {
    await setDoc(
      userRef,
      {
        displayName: firebaseUser.displayName || userSnap.data().displayName,
        photoUrl: firebaseUser.photoURL || userSnap.data().photoUrl,
        authProvider: firebaseUser.isAnonymous ? "anonymous" : "google",
      },
      { merge: true }
    );
  }
}
