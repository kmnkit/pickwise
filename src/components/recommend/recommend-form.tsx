"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, Camera, X, Loader2 } from "lucide-react";
import { uploadReceiptImage } from "@/lib/storage";
import {
  createRecommendation,
  hasUserRecommended,
} from "@/lib/firestore/recommendations";
import { toast } from "sonner";
import type { Product, ReceiptData } from "@/types";

export function RecommendForm({ product }: { product: Product }) {
  const { user } = useAuth();
  const router = useRouter();

  const [reason, setReason] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("파일 크기 초과", { description: "5MB 이하의 이미지를 선택해주세요." });
      return;
    }

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast.error("지원하지 않는 형식", { description: "JPEG 또는 PNG 이미지만 가능합니다." });
      return;
    }

    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  }

  function removeReceipt() {
    setReceiptFile(null);
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptPreview(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !reason.trim()) return;

    setSubmitting(true);
    try {
      // Check duplicate
      const alreadyRecommended = await hasUserRecommended(product.id, user.uid);
      if (alreadyRecommended) {
        toast.error("이미 추천하셨습니다", { description: "같은 제품은 한 번만 추천할 수 있습니다." });
        setSubmitting(false);
        return;
      }

      let receiptImageUrl: string | null = null;
      let receiptData: ReceiptData | null = null;
      let isVerified = false;

      // Upload receipt and verify via OCR
      if (receiptFile) {
        receiptImageUrl = await uploadReceiptImage(user.uid, receiptFile);

        // Call OCR API route
        const ocrResponse = await fetch("/api/verify-receipt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: receiptImageUrl,
            productName: product.name,
          }),
        });

        if (ocrResponse.ok) {
          const ocrResult = await ocrResponse.json();
          isVerified = ocrResult.verified;
          receiptData = ocrResult.receiptData;
        }
      }

      await createRecommendation({
        productId: product.id,
        userId: user.uid,
        userName: user.displayName || "익명 사용자",
        reason: reason.trim(),
        isVerified,
        receiptImageUrl,
        receiptData,
      });

      toast.success(isVerified ? "인증된 추천 완료!" : "추천 완료!", {
        description: isVerified
          ? "실구매 인증 뱃지가 부여되었습니다."
          : "추천이 등록되었습니다.",
      });

      router.push(`/product/${product.id}`);
      router.refresh();
    } catch (error) {
      console.error("Recommendation failed:", error);
      toast.error("오류 발생", { description: "잠시 후 다시 시도해주세요." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Product info */}
      <div className="glass-card p-4">
        <h2 className="font-semibold">{product.name}</h2>
        <p className="text-sm text-muted-foreground">{product.brand}</p>
      </div>

      {/* Reason */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          추천 이유 <span className="text-destructive">*</span>
        </label>
        <textarea
          placeholder="이 제품을 추천하는 이유를 200자 이내로 작성해주세요"
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, 200))}
          maxLength={200}
          rows={4}
          className="w-full glass-input rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none"
        />
        <p className="text-xs text-muted-foreground text-right">
          {reason.length}/200
        </p>
      </div>

      {/* Receipt upload */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          영수증 인증 <Badge variant="secondary" className="ml-1">선택</Badge>
        </label>
        <p className="text-xs text-muted-foreground">
          영수증을 업로드하면 실구매 인증 뱃지를 받을 수 있습니다.
        </p>

        {receiptPreview ? (
          <div className="relative glass-card p-2 inline-block">
            <img
              src={receiptPreview}
              alt="영수증 미리보기"
              className="max-h-48 rounded-lg"
            />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
              onClick={removeReceipt}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <label className="glass-card-hover flex flex-col items-center justify-center p-8 cursor-pointer">
            <div className="flex gap-2 mb-2">
              <Camera className="h-5 w-5 text-muted-foreground" />
              <Upload className="h-5 w-5 text-muted-foreground" />
            </div>
            <span className="text-sm text-muted-foreground">
              영수증 촬영 또는 파일 선택
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Submit */}
      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={!reason.trim() || submitting}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            처리 중...
          </>
        ) : (
          "추천 등록하기"
        )}
      </Button>
    </form>
  );
}
