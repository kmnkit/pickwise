"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export function SuggestForm({ categoryId }: { categoryId?: string }) {
  const { user, isGoogleUser } = useAuth();
  const router = useRouter();

  const [productName, setProductName] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isGoogleUser) {
      await signInWithGoogle();
      return;
    }

    if (!user || !productName.trim()) return;

    setSubmitting(true);
    try {
      await addDoc(collection(getDb(), "suggestions"), {
        productName: productName.trim(),
        categoryId: categoryId || "",
        userId: user.uid,
        reason: reason.trim(),
        createdAt: serverTimestamp(),
      });

      toast.success("등록 요청 완료", {
        description: "검토 후 제품이 추가됩니다. 감사합니다!",
      });

      router.push("/");
    } catch (error) {
      console.error("Suggestion failed:", error);
      toast.error("오류 발생", { description: "잠시 후 다시 시도해주세요." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">
          제품명 <span className="text-destructive">*</span>
        </label>
        <input
          type="text"
          placeholder="예: Sony Alpha 7C II"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="w-full glass-input rounded-xl h-10 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">추천 이유 (선택)</label>
        <textarea
          placeholder="이 제품을 왜 후보에 추가하고 싶으신가요?"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className="w-full glass-input rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none"
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={!productName.trim() || submitting}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            처리 중...
          </>
        ) : !isGoogleUser ? (
          "Google로 로그인하고 등록하기"
        ) : (
          "제품 등록 요청하기"
        )}
      </Button>
    </form>
  );
}
