import Link from "next/link";
import type { Category } from "@/types";

export function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {categories.map((category) => (
        <Link key={category.id} href={`/ranking/${category.slug}`}>
          <div className="glass-card-hover p-4 text-center">
            <h3 className="font-medium text-sm">{category.name}</h3>
            <p className="text-xs text-muted-foreground mt-1">
              {category.productCount}개 제품
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
