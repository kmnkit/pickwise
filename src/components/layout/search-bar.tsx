"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
        className={`absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground ${
          isLarge ? "h-5 w-5" : "h-4 w-4"
        }`}
      />
      <input
        type="text"
        placeholder="어떤 제품을 찾고 계세요? (예: 컴팩트 카메라)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`w-full glass-input rounded-2xl pl-11 pr-4 text-foreground placeholder:text-muted-foreground focus:outline-none ${
          isLarge ? "h-14 text-lg" : "h-10 text-sm"
        }`}
      />
    </form>
  );
}
