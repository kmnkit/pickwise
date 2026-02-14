import { RecommendationCard } from "./recommendation-card";
import { MessageSquare } from "lucide-react";
import type { Recommendation } from "@/types";

export function RecommendationList({
  recommendations,
}: {
  recommendations: Recommendation[];
}) {
  if (recommendations.length === 0) {
    return (
      <div className="glass-card p-8 text-center space-y-3">
        <div
          className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-muted-foreground"
          style={{
            background: "rgba(37, 99, 235, 0.06)",
          }}
        >
          <MessageSquare className="h-6 w-6" />
        </div>
        <p className="text-muted-foreground font-medium">아직 추천이 없습니다</p>
        <p className="text-sm text-muted-foreground">
          첫 번째 추천을 남겨 다른 사용자에게 도움을 주세요!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recommendations.map((rec) => (
        <RecommendationCard key={rec.id} recommendation={rec} />
      ))}
    </div>
  );
}
