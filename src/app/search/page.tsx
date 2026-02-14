export const dynamic = "force-dynamic";

import Link from "next/link";
import { SearchBar } from "@/components/layout/search-bar";
import { searchCategories } from "@/lib/firestore/search";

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
        <div className="glass-card p-8 text-center space-y-2">
          <p className="text-muted-foreground">검색 결과가 없습니다.</p>
          <Link href="/suggest" className="text-primary text-sm hover:underline">
            새 카테고리/제품 등록 요청하기
          </Link>
        </div>
      )}
    </div>
  );
}
