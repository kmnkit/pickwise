import { RecommendationCard } from "./recommendation-card";
import type { Recommendation } from "@/types";

export function RecommendationList({
  recommendations,
}: {
  recommendations: Recommendation[];
}) {
  if (recommendations.length === 0) {
    return (
      <div className="glass-card p-6 text-center text-muted-foreground">
        아직 추천이 없습니다. 첫 번째 추천을 남겨보세요!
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
