"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ShieldCheck } from "lucide-react";
import { likeRecommendation } from "@/lib/firestore/recommendations";
import { useState } from "react";
import type { Recommendation } from "@/types";

export function RecommendationCard({
  recommendation,
}: {
  recommendation: Recommendation;
}) {
  const [likes, setLikes] = useState(recommendation.likes);
  const [liked, setLiked] = useState(false);

  const displayName = recommendation.userName || "익명 사용자";

  async function handleLike() {
    if (liked) return;
    setLiked(true);
    setLikes((prev) => prev + 1);
    await likeRecommendation(recommendation.id);
  }

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Avatar className="h-6 w-6">
          <AvatarFallback className="text-xs">
            {displayName.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <span className="text-sm font-medium">{displayName}</span>
        {recommendation.isVerified && (
          <Badge className="badge-verified">
            <ShieldCheck className="h-3 w-3" />
            실구매 인증
          </Badge>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {recommendation.createdAt?.toDate?.()
            ? new Date(recommendation.createdAt.toDate()).toLocaleDateString("ko-KR")
            : ""}
        </span>
      </div>

      <p className="text-sm leading-relaxed">{recommendation.reason}</p>

      {/* Receipt verification details */}
      {recommendation.isVerified && recommendation.receiptData && (
        <div
          className="flex items-center gap-2 text-xs text-muted-foreground rounded-lg px-3 py-1.5"
          style={{
            background: "rgba(16, 185, 129, 0.05)",
            border: "1px solid rgba(16, 185, 129, 0.1)",
          }}
        >
          {recommendation.receiptData.date && (
            <span>구매일: {recommendation.receiptData.date}</span>
          )}
          {recommendation.receiptData.date && recommendation.receiptData.store && (
            <span>·</span>
          )}
          {recommendation.receiptData.store && (
            <span>매장: {recommendation.receiptData.store}</span>
          )}
        </div>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={handleLike}
        className={`cursor-pointer ${liked ? "text-primary" : "text-muted-foreground"}`}
      >
        <ThumbsUp className="h-3.5 w-3.5 mr-1" />
        {likes}
      </Button>
    </div>
  );
}
