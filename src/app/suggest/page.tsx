import { SuggestForm } from "@/components/suggest/suggest-form";

interface SuggestPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function SuggestPage({ searchParams }: SuggestPageProps) {
  const { category } = await searchParams;

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold">새 제품 등록 요청</h1>
        <p className="text-sm text-muted-foreground mt-1">
          찾으시는 제품이 목록에 없다면 등록을 요청해주세요.
        </p>
      </div>
      <SuggestForm categoryId={category} />
    </div>
  );
}
