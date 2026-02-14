export const dynamic = "force-dynamic";

import Link from "next/link";
import { SearchBar } from "@/components/layout/search-bar";
import { searchCategories } from "@/lib/firestore/search";
import { SearchX } from "lucide-react";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const searchQuery = q || "";
  const results = searchQuery ? await searchCategories(searchQuery) : [];

  return (
    <div className="space-y-6">
      <SearchBar />

      {searchQuery && (
        <p className="text-sm text-muted-foreground">
          &ldquo;{searchQuery}&rdquo; 검색 결과 ({results.length}개)
        </p>
      )}

      <div className="space-y-3">
        {results.map((category) => (
          <Link key={category.id} href={`/ranking/${category.slug}`}>
            <div className="glass-card-hover p-4">
              <h3 className="font-semibold">{category.name}</h3>
              <p className="text-sm text-muted-foreground">
                {category.productCount}개 제품 · {category.tags.join(", ")}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {searchQuery && results.length === 0 && (
        <div className="glass-card p-8 text-center space-y-3">
          <div
            className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-muted-foreground"
            style={{ background: "rgba(37, 99, 235, 0.06)" }}
          >
            <SearchX className="h-6 w-6" />
          </div>
          <p className="text-muted-foreground font-medium">검색 결과가 없습니다</p>
          <p className="text-sm text-muted-foreground">
            다른 키워드로 검색하거나 새 제품을 등록 요청해보세요.
          </p>
          <Link href="/suggest" className="text-primary text-sm font-medium hover:underline cursor-pointer">
            새 카테고리/제품 등록 요청하기
          </Link>
        </div>
      )}
    </div>
  );
}
