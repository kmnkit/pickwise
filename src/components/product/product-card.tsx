import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/types";

export function ProductCard({
  product,
  rank,
}: {
  product: Product;
  rank?: number;
}) {
  const verifiedRatio =
    product.recommendCount > 0
      ? Math.round(
          (product.verifiedRecommendCount / product.recommendCount) * 100
        )
      : 0;

  return (
    <Link href={`/product/${product.id}`}>
      <div className="glass-card-hover p-4 flex gap-4">
        {rank && (
          <div
            className="flex-shrink-0 w-8 h-8 rounded-full font-bold flex items-center justify-center text-sm text-primary"
            style={{
              background: "rgba(37, 99, 235, 0.08)",
              backdropFilter: "blur(4px)",
            }}
          >
            {rank}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold truncate">{product.name}</h3>
            <span className="text-xs text-muted-foreground">{product.brand}</span>
          </div>
          {product.aiSummary && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {product.aiSummary}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs text-muted-foreground">
              추천 {product.recommendCount}
            </span>
            {product.verifiedRecommendCount > 0 && (
              <Badge variant="secondary" className="badge-verified">
                실구매 {verifiedRatio}%
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
