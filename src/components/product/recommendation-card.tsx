"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThumbsUp } from "lucide-react";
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
          <AvatarFallback className="text-xs">U</AvatarFallback>
        </Avatar>
        {recommendation.isVerified && (
          <Badge className="badge-verified">실구매 인증</Badge>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {recommendation.createdAt?.toDate?.()
            ? new Date(recommendation.createdAt.toDate()).toLocaleDateString("ko-KR")
            : ""}
        </span>
      </div>
      <p className="text-sm leading-relaxed">{recommendation.reason}</p>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLike}
        className={liked ? "text-primary" : "text-muted-foreground"}
      >
        <ThumbsUp className="h-3.5 w-3.5 mr-1" />
        {likes}
      </Button>
    </div>
  );
}
