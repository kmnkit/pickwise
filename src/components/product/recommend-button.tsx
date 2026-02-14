"use client";

import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { hasUserRecommended } from "@/lib/firestore/recommendations";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, CheckCircle2, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

export function RecommendButton({ productId }: { productId: string }) {
  const { user, isGoogleUser } = useAuth();
  const router = useRouter();
  const [alreadyRecommended, setAlreadyRecommended] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!user || !isGoogleUser) return;
    setChecking(true);
    hasUserRecommended(productId, user.uid)
      .then(setAlreadyRecommended)
      .finally(() => setChecking(false));
  }, [productId, user, isGoogleUser]);

  async function handleClick() {
    if (!isGoogleUser) {
      await signInWithGoogle();
    }
    router.push(`/recommend/${productId}`);
  }

  if (checking) {
    return (
      <Button className="w-full" size="lg" disabled>
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        확인 중...
      </Button>
    );
  }

  if (alreadyRecommended) {
    return (
      <Button className="w-full" size="lg" variant="secondary" disabled>
        <CheckCircle2 className="h-4 w-4 mr-2" />
        이미 추천하셨습니다
      </Button>
    );
  }

  return (
    <Button onClick={handleClick} className="w-full cursor-pointer" size="lg">
      <MessageSquarePlus className="h-4 w-4 mr-2" />
      이 제품 추천하기
    </Button>
  );
}
