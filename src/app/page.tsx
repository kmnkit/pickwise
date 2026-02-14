export const dynamic = "force-dynamic";

import { SearchBar } from "@/components/layout/search-bar";
import { CategoryGrid } from "@/components/home/category-grid";
import { TrendingProducts } from "@/components/home/trending-products";
import { getCategories } from "@/lib/firestore/categories";
import { getTopProducts } from "@/lib/firestore/products";

export default async function HomePage() {
  const [categories, topProducts] = await Promise.all([
    getCategories(),
    getTopProducts(5),
  ]);

  return (
    <div className="space-y-8">
      {/* Hero Search */}
      <section className="py-8 text-center space-y-4">
        <h1 className="text-3xl font-bold">
          무엇을 살지 고민될 때
        </h1>
        <p className="text-muted-foreground">
          실구매자들의 인증된 추천으로 최적의 선택을 도와드립니다
        </p>
        <div className="max-w-xl mx-auto">
          <SearchBar size="large" />
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">인기 카테고리</h2>
          <CategoryGrid categories={categories} />
        </section>
      )}

      {/* Trending */}
      {topProducts.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">지금 뜨는 추천</h2>
          <TrendingProducts products={topProducts} />
        </section>
      )}
    </div>
  );
}
