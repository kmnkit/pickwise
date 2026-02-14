import Link from "next/link";
import type { Category } from "@/types";
import { getCategoryIcon } from "@/lib/category-icons";

export function CategoryGrid({ categories }: { categories: Category[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {categories.map((category) => {
        const Icon = getCategoryIcon(category.icon || "");
        return (
          <Link key={category.id} href={`/ranking/${category.slug}`}>
            <div className="glass-card-hover p-4 text-center space-y-2">
              <div
                className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center text-primary"
                style={{
                  background: "rgba(37, 99, 235, 0.08)",
                  backdropFilter: "blur(4px)",
                }}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-medium text-sm">{category.name}</h3>
              <p className="text-xs text-muted-foreground">
                {category.productCount}개 제품
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
