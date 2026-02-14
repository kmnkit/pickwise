export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getProductById } from "@/lib/firestore/products";
import { getRecommendationsByProduct } from "@/lib/firestore/recommendations";
import { getCategoryById } from "@/lib/firestore/categories";
import { RecommendationList } from "@/components/product/recommendation-list";
import { RecommendButton } from "@/components/product/recommend-button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface ProductPageProps {
  params: Promise<{ productId: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { productId } = await params;
  const product = await getProductById(productId);
  if (!product) notFound();

  const [recommendations, category] = await Promise.all([
    getRecommendationsByProduct(productId),
    getCategoryById(product.categoryId),
  ]);

  const verifiedRatio =
    product.recommendCount > 0
      ? Math.round(
          (product.verifiedRecommendCount / product.recommendCount) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      {category && (
        <div className="text-sm text-muted-foreground">
          <Link href={`/ranking/${category.slug}`} className="hover:underline">
            {category.name}
          </Link>
          <span className="mx-2">/</span>
          <span>{product.name}</span>
        </div>
      )}

      {/* Product Header */}
      <div className="glass-card-strong p-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">{product.name}</h1>
          <p className="text-muted-foreground">{product.brand}</p>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm">추천 {product.recommendCount}개</span>
          {product.verifiedRecommendCount > 0 && (
            <Badge className="badge-verified">
              실구매 인증 {verifiedRatio}%
            </Badge>
          )}
        </div>

        {/* AI Summary */}
        {product.aiSummary && (
          <div
            className="rounded-xl p-4"
            style={{
              background: "rgba(37, 99, 235, 0.06)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(37, 99, 235, 0.1)",
            }}
          >
            <h3 className="text-sm font-medium text-primary mb-1">
              AI 핵심 요약
            </h3>
            <p className="text-sm leading-relaxed">{product.aiSummary}</p>
          </div>
        )}

        {/* Best Review */}
        {product.bestReview && (
          <div
            className="rounded-xl p-4"
            style={{
              background: "rgba(245, 158, 11, 0.06)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(245, 158, 11, 0.12)",
            }}
          >
            <h3 className="text-sm font-medium text-amber-700 mb-1">
              베스트 한줄평
            </h3>
            <p className="text-sm">&ldquo;{product.bestReview.text}&rdquo;</p>
          </div>
        )}

        {/* Specs */}
        {Object.keys(product.specs).length > 0 && (
          <>
            <div
              className="h-px w-full"
              style={{ background: "rgba(255, 255, 255, 0.4)" }}
            />
            <div>
              <h3 className="text-sm font-medium mb-2">주요 스펙</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-muted-foreground">{key}</span>
                    <span className="font-medium">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Recommend CTA */}
      <RecommendButton productId={productId} />

      {/* Recommendations */}
      <section>
        <h2 className="text-lg font-semibold mb-3">
          추천 ({recommendations.length})
        </h2>
        <RecommendationList recommendations={recommendations} />
      </section>
    </div>
  );
}
