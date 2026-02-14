"use client";

import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { useState } from "react";

export function LoginButton() {
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleLogin} disabled={loading} variant="outline">
      {loading ? "로그인 중..." : "Google로 로그인"}
    </Button>
  );
}
