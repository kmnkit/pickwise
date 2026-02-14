"use client";

import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { MessageSquarePlus } from "lucide-react";

export function RecommendButton({ productId }: { productId: string }) {
  const { isGoogleUser } = useAuth();
  const router = useRouter();

  async function handleClick() {
    if (!isGoogleUser) {
      await signInWithGoogle();
    }
    router.push(`/recommend/${productId}`);
  }

  return (
    <Button onClick={handleClick} className="w-full" size="lg">
      <MessageSquarePlus className="h-4 w-4 mr-2" />
      이 제품 추천하기
    </Button>
  );
}
