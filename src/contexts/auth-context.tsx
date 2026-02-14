"use client";

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { getAuthInstance } from "@/lib/firebase";
import { signInAsAnonymous } from "@/lib/auth";

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  isGoogleUser: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isGoogleUser: false,
  refreshUser: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setVersion] = useState(0);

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

  const refreshUser = useCallback(async () => {
    const currentUser = getAuthInstance().currentUser;
    if (currentUser) {
      await currentUser.reload();
      setUser(currentUser);
      setVersion(v => v + 1); // Force re-render since same reference
    }
  }, []);

  const isGoogleUser = user?.providerData.some(
    (p) => p.providerId === "google.com"
  ) ?? false;

  return (
    <AuthContext.Provider value={{ user, loading, isGoogleUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
