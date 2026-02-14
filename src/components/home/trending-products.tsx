import { ProductCard } from "@/components/product/product-card";
import type { Product } from "@/types";

export function TrendingProducts({ products }: { products: Product[] }) {
  return (
    <div className="space-y-3">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} rank={index + 1} />
      ))}
    </div>
  );
}
