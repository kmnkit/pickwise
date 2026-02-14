"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { getAuthInstance } from "@/lib/firebase";
import { signInAsAnonymous } from "@/lib/auth";

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  isGoogleUser: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isGoogleUser: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getAuthInstance(), async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        // Auto sign-in as anonymous
        const anonUser = await signInAsAnonymous();
        setUser(anonUser);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const isGoogleUser = user?.providerData.some(
    (p) => p.providerId === "google.com"
  ) ?? false;

  return (
    <AuthContext.Provider value={{ user, loading, isGoogleUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
