"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export function SearchBar({ size = "default" }: { size?: "default" | "large" }) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }

  const isLarge = size === "large";

  return (
    <form onSubmit={handleSubmit} className="relative w-full">
      <Search
        className={`absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground ${
          isLarge ? "h-5 w-5" : "h-4 w-4"
        }`}
      />
      <Input
        type="text"
        placeholder="어떤 제품을 찾고 계세요? (예: 컴팩트 카메라)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`pl-10 bg-white border-gray-200 ${
          isLarge ? "h-14 text-lg rounded-2xl" : "h-10 rounded-xl"
        }`}
      />
    </form>
  );
}
