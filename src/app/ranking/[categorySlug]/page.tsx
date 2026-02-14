export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { SearchBar } from "@/components/layout/search-bar";
import { ProductCard } from "@/components/product/product-card";
import { getCategoryBySlug } from "@/lib/firestore/categories";
import { getProductsByCategory } from "@/lib/firestore/products";
import { Badge } from "@/components/ui/badge";
import { PackageOpen } from "lucide-react";

interface RankingPageProps {
  params: Promise<{ categorySlug: string }>;
}

export default async function RankingPage({ params }: RankingPageProps) {
  const { categorySlug } = await params;
  const category = await getCategoryBySlug(categorySlug);
  if (!category) notFound();

  const products = await getProductsByCategory(category.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{category.name} 랭킹</h1>
        <div className="flex gap-2 mt-2">
          {category.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      <SearchBar />

      <div className="space-y-3">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} rank={index + 1} />
        ))}
      </div>

      {products.length === 0 && (
        <div className="glass-card p-8 text-center space-y-3">
          <div
            className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-muted-foreground"
            style={{ background: "rgba(37, 99, 235, 0.06)" }}
          >
            <PackageOpen className="h-6 w-6" />
          </div>
          <p className="text-muted-foreground font-medium">아직 등록된 제품이 없습니다</p>
          <p className="text-sm text-muted-foreground">
            아래에서 제품 등록을 요청해보세요!
          </p>
        </div>
      )}

      {/* Suggest product CTA */}
      <div className="glass-card p-6 text-center">
        <p className="text-muted-foreground mb-3">찾으시는 제품이 없나요?</p>
        <Link
          href={`/suggest?category=${category.id}`}
          className="text-primary font-medium hover:underline cursor-pointer"
        >
          새 제품 등록 요청하기
        </Link>
      </div>
    </div>
  );
}
