import { notFound } from "next/navigation";
import { getProductById } from "@/lib/firestore/products";
import { RecommendForm } from "@/components/recommend/recommend-form";

interface RecommendPageProps {
  params: Promise<{ productId: string }>;
}

export default async function RecommendPage({ params }: RecommendPageProps) {
  const { productId } = await params;
  const product = await getProductById(productId);
  if (!product) notFound();

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="text-xl font-bold">제품 추천하기</h1>
      <RecommendForm product={product} />
    </div>
  );
}
