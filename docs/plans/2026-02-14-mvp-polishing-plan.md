# MVP Polishing Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Polish PickWise MVP with user trust features, AI auto-generation, and visual enhancements to create a deployment-ready product.

**Architecture:** Three independent feature tracks (Trust, AI, Visual) that share type changes. Types are updated first, then each track can proceed independently. All changes use existing Firestore data layer and glass design system.

**Tech Stack:** Next.js 16, TypeScript, Firestore, Gemini 2.0 Flash, Lucide React icons, Tailwind CSS v4

---

### Task 1: Update Types

**Files:**
- Modify: `src/types/index.ts`

**Step 1: Add `userName` to Recommendation type**

Add `userName` field to `Recommendation` interface at `src/types/index.ts:43-53`:

```typescript
export interface Recommendation {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  reason: string;
  isVerified: boolean;
  receiptImageUrl: string | null;
  receiptData: ReceiptData | null;
  likes: number;
  createdAt: Timestamp;
}
```

**Step 2: Add `icon` to Category type**

Add `icon` field to `Category` interface at `src/types/index.ts:3-11`:

```typescript
export interface Category {
  id: string;
  name: string;
  slug: string;
  tags: string[];
  icon: string;
  productCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Step 3: Add `aiSummaryUpdatedAt` to Product type**

Add field to `Product` interface at `src/types/index.ts:18-35`:

```typescript
export interface Product {
  id: string;
  categoryId: string;
  name: string;
  brand: string;
  imageUrl: string;
  specs: ProductSpecs;
  recommendCount: number;
  verifiedRecommendCount: number;
  aiSummary: string;
  aiSummaryUpdatedAt: Timestamp | null;
  bestReview: {
    text: string;
    userId: string;
    displayName: string;
  } | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Step 4: Run build to verify types**

Run: `npm run build`
Expected: Build succeeds (existing code handles missing fields gracefully via Firestore)

**Step 5: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: add userName, icon, aiSummaryUpdatedAt type fields for MVP polishing"
```

---

### Task 2: Denormalize userName on Recommendation Creation

**Files:**
- Modify: `src/lib/firestore/recommendations.ts:49-79`
- Modify: `src/components/recommend/recommend-form.tsx`

**Step 1: Update createRecommendation to accept userName**

In `src/lib/firestore/recommendations.ts`, add `userName` to the function parameter and the doc:

```typescript
export async function createRecommendation(data: {
  productId: string;
  userId: string;
  userName: string;
  reason: string;
  isVerified: boolean;
  receiptImageUrl: string | null;
  receiptData: { productName: string; date: string; store: string } | null;
}): Promise<string> {
  const db = getDb();
  const docRef = await addDoc(collection(db, "recommendations"), {
    ...data,
    likes: 0,
    createdAt: serverTimestamp(),
  });

  // Update product counts (denormalized)
  const productRef = doc(db, "products", data.productId);
  await updateDoc(productRef, {
    recommendCount: increment(1),
    ...(data.isVerified ? { verifiedRecommendCount: increment(1) } : {}),
  });

  // Update user counts
  const userRef = doc(db, "users", data.userId);
  await updateDoc(userRef, {
    recommendCount: increment(1),
    ...(data.isVerified ? { verifiedCount: increment(1) } : {}),
  });

  return docRef.id;
}
```

**Step 2: Pass userName from RecommendForm**

In `src/components/recommend/recommend-form.tsx`, update the `createRecommendation` call (around line 90):

```typescript
await createRecommendation({
  productId: product.id,
  userId: user.uid,
  userName: user.displayName || "익명 사용자",
  reason: reason.trim(),
  isVerified,
  receiptImageUrl,
  receiptData,
});
```

**Step 3: Run build**

Run: `npm run build`
Expected: PASS

**Step 4: Commit**

```bash
git add src/lib/firestore/recommendations.ts src/components/recommend/recommend-form.tsx
git commit -m "feat: denormalize userName on recommendation creation"
```

---

### Task 3: Update RecommendationCard with Name and Receipt Details

**Files:**
- Modify: `src/components/product/recommendation-card.tsx`

**Step 1: Rewrite RecommendationCard**

Replace the entire component in `src/components/product/recommendation-card.tsx`:

```tsx
"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ShieldCheck } from "lucide-react";
import { likeRecommendation } from "@/lib/firestore/recommendations";
import { useState } from "react";
import type { Recommendation } from "@/types";

export function RecommendationCard({
  recommendation,
}: {
  recommendation: Recommendation;
}) {
  const [likes, setLikes] = useState(recommendation.likes);
  const [liked, setLiked] = useState(false);

  const displayName = recommendation.userName || "익명 사용자";

  async function handleLike() {
    if (liked) return;
    setLiked(true);
    setLikes((prev) => prev + 1);
    await likeRecommendation(recommendation.id);
  }

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Avatar className="h-6 w-6">
          <AvatarFallback className="text-xs">
            {displayName.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <span className="text-sm font-medium">{displayName}</span>
        {recommendation.isVerified && (
          <Badge className="badge-verified">
            <ShieldCheck className="h-3 w-3" />
            실구매 인증
          </Badge>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {recommendation.createdAt?.toDate?.()
            ? new Date(recommendation.createdAt.toDate()).toLocaleDateString("ko-KR")
            : ""}
        </span>
      </div>

      <p className="text-sm leading-relaxed">{recommendation.reason}</p>

      {/* Receipt verification details */}
      {recommendation.isVerified && recommendation.receiptData && (
        <div
          className="flex items-center gap-2 text-xs text-muted-foreground rounded-lg px-3 py-1.5"
          style={{
            background: "rgba(16, 185, 129, 0.05)",
            border: "1px solid rgba(16, 185, 129, 0.1)",
          }}
        >
          {recommendation.receiptData.date && (
            <span>구매일: {recommendation.receiptData.date}</span>
          )}
          {recommendation.receiptData.date && recommendation.receiptData.store && (
            <span>·</span>
          )}
          {recommendation.receiptData.store && (
            <span>매장: {recommendation.receiptData.store}</span>
          )}
        </div>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={handleLike}
        className={`cursor-pointer ${liked ? "text-primary" : "text-muted-foreground"}`}
      >
        <ThumbsUp className="h-3.5 w-3.5 mr-1" />
        {likes}
      </Button>
    </div>
  );
}
```

**Step 2: Run build**

Run: `npm run build`
Expected: PASS

**Step 3: Commit**

```bash
git add src/components/product/recommendation-card.tsx
git commit -m "feat: display recommender name and receipt verification details"
```

---

### Task 4: Duplicate Recommendation Prevention in UI

**Files:**
- Modify: `src/components/product/recommend-button.tsx`

**Step 1: Rewrite RecommendButton with duplicate check**

Replace the component in `src/components/product/recommend-button.tsx`:

```tsx
"use client";

import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { hasUserRecommended } from "@/lib/firestore/recommendations";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, CheckCircle2, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

export function RecommendButton({ productId }: { productId: string }) {
  const { user, isGoogleUser } = useAuth();
  const router = useRouter();
  const [alreadyRecommended, setAlreadyRecommended] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!user || !isGoogleUser) return;
    setChecking(true);
    hasUserRecommended(productId, user.uid)
      .then(setAlreadyRecommended)
      .finally(() => setChecking(false));
  }, [productId, user, isGoogleUser]);

  async function handleClick() {
    if (!isGoogleUser) {
      await signInWithGoogle();
    }
    router.push(`/recommend/${productId}`);
  }

  if (checking) {
    return (
      <Button className="w-full" size="lg" disabled>
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        확인 중...
      </Button>
    );
  }

  if (alreadyRecommended) {
    return (
      <Button className="w-full" size="lg" variant="secondary" disabled>
        <CheckCircle2 className="h-4 w-4 mr-2" />
        이미 추천하셨습니다
      </Button>
    );
  }

  return (
    <Button onClick={handleClick} className="w-full cursor-pointer" size="lg">
      <MessageSquarePlus className="h-4 w-4 mr-2" />
      이 제품 추천하기
    </Button>
  );
}
```

**Step 2: Run build**

Run: `npm run build`
Expected: PASS

**Step 3: Commit**

```bash
git add src/components/product/recommend-button.tsx
git commit -m "feat: show already-recommended state on recommend button"
```

---

### Task 5: AI Summary Auto-Generation Trigger

**Files:**
- Modify: `src/lib/firestore/recommendations.ts`
- Modify: `src/app/api/generate-summary/route.ts`

**Step 1: Add AI trigger to createRecommendation**

In `src/lib/firestore/recommendations.ts`, add the trigger logic after user count update. Add `getDoc` to the import:

```typescript
import {
  collection,
  getDocs,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  doc,
  getDoc,
  updateDoc,
  increment,
  serverTimestamp,
} from "firebase/firestore";
```

Then after the user count update section in `createRecommendation`, add:

```typescript
  // Trigger AI summary generation if conditions met
  if (data.isVerified) {
    triggerAISummaryIfNeeded(data.productId).catch(console.error);
  }

  return docRef.id;
}

async function triggerAISummaryIfNeeded(productId: string): Promise<void> {
  const productSnap = await getDoc(doc(getDb(), "products", productId));
  if (!productSnap.exists()) return;

  const product = productSnap.data();
  const verifiedCount = product.verifiedRecommendCount ?? 0;

  if (verifiedCount < 3) return;

  // Check if summary needs regeneration
  const lastUpdated = product.aiSummaryUpdatedAt?.toDate?.();
  if (product.aiSummary && lastUpdated) {
    // Count verified recommendations since last summary
    const recentVerified = await getDocs(
      query(
        collection(getDb(), "recommendations"),
        where("productId", "==", productId),
        where("isVerified", "==", true),
        where("createdAt", ">", product.aiSummaryUpdatedAt),
        limit(2)
      )
    );
    if (recentVerified.size < 2) return;
  }

  // Fire-and-forget: call generate-summary API
  const recommendations = await getDocs(
    query(
      collection(getDb(), "recommendations"),
      where("productId", "==", productId),
      orderBy("isVerified", "desc"),
      orderBy("likes", "desc"),
      limit(20)
    )
  );

  const recData = recommendations.docs.map((d) => d.data());

  fetch("/api/generate-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      productId,
      productName: product.name,
      recommendations: recData,
    }),
  }).catch(console.error);
}
```

**Step 2: Update generate-summary API to save to Firestore and select bestReview**

Replace `src/app/api/generate-summary/route.ts`:

```typescript
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function getAI() {
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
}

function getAdminDb() {
  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
    });
  }
  return getFirestore();
}

export async function POST(request: NextRequest) {
  try {
    const { productId, productName, recommendations } = await request.json();

    if (!productName || !recommendations?.length) {
      return NextResponse.json(
        { error: "productName and recommendations are required" },
        { status: 400 }
      );
    }

    // Prioritize verified recommendations
    const sorted = [...recommendations].sort(
      (a: { isVerified: boolean }, b: { isVerified: boolean }) =>
        (b.isVerified ? 1 : 0) - (a.isVerified ? 1 : 0)
    );

    const reviewTexts = sorted
      .slice(0, 20)
      .map(
        (r: { isVerified: boolean; reason: string }, i: number) =>
          `${i + 1}. ${r.isVerified ? "[실구매 인증]" : ""} ${r.reason}`
      )
      .join("\n");

    const response = await getAI().models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `다음은 "${productName}" 제품에 대한 사용자 추천 리뷰입니다:

${reviewTexts}

위 리뷰들을 분석하여 200자 이내의 핵심 장단점 요약을 작성해주세요.
- [실구매 인증] 태그가 있는 리뷰를 우선 반영
- 자연스러운 한국어로 작성
- 장점과 단점을 균형있게 포함
- 요약만 반환 (추가 설명 없이)`,
            },
          ],
        },
      ],
    });

    const summary = response.text?.trim() || "";

    // Select best review: highest-liked verified recommendation
    const verifiedRecs = sorted.filter(
      (r: { isVerified: boolean }) => r.isVerified
    );
    const bestRec = verifiedRecs.sort(
      (a: { likes: number }, b: { likes: number }) => (b.likes ?? 0) - (a.likes ?? 0)
    )[0] as { reason: string; userId: string; userName?: string } | undefined;

    // Save to Firestore if productId provided
    if (productId) {
      try {
        const adminDb = getAdminDb();
        const updateData: Record<string, unknown> = {
          aiSummary: summary,
          aiSummaryUpdatedAt: new Date(),
        };
        if (bestRec) {
          updateData.bestReview = {
            text: bestRec.reason,
            userId: bestRec.userId,
            displayName: bestRec.userName || "익명 사용자",
          };
        }
        await adminDb.doc(`products/${productId}`).update(updateData);
      } catch (dbError) {
        console.error("Failed to update product with summary:", dbError);
      }
    }

    return NextResponse.json({
      summary,
      bestReview: bestRec
        ? { text: bestRec.reason, userId: bestRec.userId }
        : null,
    });
  } catch (error) {
    console.error("Summary generation error:", error);
    return NextResponse.json(
      { error: "Summary generation failed" },
      { status: 500 }
    );
  }
}
```

**Note:** This uses Firebase Admin SDK for server-side Firestore writes. If `FIREBASE_ADMIN_CLIENT_EMAIL` and `FIREBASE_ADMIN_PRIVATE_KEY` env vars are not set, the summary will still be returned but won't be saved. Add these env vars for full functionality.

**Step 3: Run build**

Run: `npm run build`
Expected: PASS

**Step 4: Commit**

```bash
git add src/lib/firestore/recommendations.ts src/app/api/generate-summary/route.ts
git commit -m "feat: auto-generate AI summary and best review when conditions met"
```

---

### Task 6: Category Icon System

**Files:**
- Create: `src/lib/category-icons.tsx`
- Modify: `src/components/home/category-grid.tsx`
- Modify: `scripts/seed.ts`

**Step 1: Create category icon mapping utility**

Create `src/lib/category-icons.tsx`:

```tsx
import {
  Camera,
  Headphones,
  BookOpen,
  Laptop,
  Smartphone,
  Watch,
  Tv,
  Gamepad2,
  ShoppingBag,
  Package,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  camera: Camera,
  headphones: Headphones,
  "book-open": BookOpen,
  laptop: Laptop,
  smartphone: Smartphone,
  watch: Watch,
  tv: Tv,
  gamepad: Gamepad2,
  "shopping-bag": ShoppingBag,
};

export function getCategoryIcon(iconName: string): LucideIcon {
  return iconMap[iconName] || Package;
}
```

**Step 2: Update CategoryGrid with icons**

Replace `src/components/home/category-grid.tsx`:

```tsx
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
```

**Step 3: Update seed data with icon field**

In `scripts/seed.ts`, update the categories array:

```typescript
const categories = [
  {
    name: "컴팩트 카메라",
    slug: "compact-camera",
    tags: ["입문용", "여행용", "브이로그"],
    icon: "camera",
    productCount: 3,
  },
  {
    name: "무선 이어폰",
    slug: "wireless-earbuds",
    tags: ["가성비", "노이즈캔슬링", "운동용"],
    icon: "headphones",
    productCount: 3,
  },
  {
    name: "전자책 리더기",
    slug: "ebook-reader",
    tags: ["독서", "가성비", "프리미엄"],
    icon: "book-open",
    productCount: 2,
  },
];
```

**Step 4: Run build**

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/category-icons.tsx src/components/home/category-grid.tsx scripts/seed.ts
git commit -m "feat: add category icon system with Lucide icons"
```

---

### Task 7: Empty State Design Enhancement

**Files:**
- Modify: `src/components/product/recommendation-list.tsx`
- Modify: `src/app/ranking/[categorySlug]/page.tsx`
- Modify: `src/app/search/page.tsx`

**Step 1: Update RecommendationList empty state**

Replace `src/components/product/recommendation-list.tsx`:

```tsx
import { RecommendationCard } from "./recommendation-card";
import { MessageSquare } from "lucide-react";
import type { Recommendation } from "@/types";

export function RecommendationList({
  recommendations,
}: {
  recommendations: Recommendation[];
}) {
  if (recommendations.length === 0) {
    return (
      <div className="glass-card p-8 text-center space-y-3">
        <div
          className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-muted-foreground"
          style={{
            background: "rgba(37, 99, 235, 0.06)",
          }}
        >
          <MessageSquare className="h-6 w-6" />
        </div>
        <p className="text-muted-foreground font-medium">아직 추천이 없습니다</p>
        <p className="text-sm text-muted-foreground">
          첫 번째 추천을 남겨 다른 사용자에게 도움을 주세요!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recommendations.map((rec) => (
        <RecommendationCard key={rec.id} recommendation={rec} />
      ))}
    </div>
  );
}
```

**Step 2: Update ranking page empty state**

In `src/app/ranking/[categorySlug]/page.tsx`, replace the empty products block:

```tsx
{products.length === 0 && (
  <div className="glass-card p-8 text-center space-y-3">
    <div
      className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-muted-foreground"
      style={{ background: "rgba(37, 99, 235, 0.06)" }}
    >
      <PackageOpen className="h-6 w-6" />
    </div>
    <p className="text-muted-foreground font-medium">아직 등록된 제품이 없습니다</p>
    <p className="text-sm text-muted-foreground">
      아래에서 제품 등록을 요청해보세요!
    </p>
  </div>
)}
```

Add `PackageOpen` to the lucide-react import in the ranking page. (Note: the ranking page doesn't currently import lucide-react, so add the import.)

**Step 3: Update search page empty state**

In `src/app/search/page.tsx`, replace the empty results block:

```tsx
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
```

Add `SearchX` to lucide-react import. (The search page doesn't currently import lucide-react, so add the import.)

**Step 4: Run build**

Run: `npm run build`
Expected: PASS

**Step 5: Commit**

```bash
git add src/components/product/recommendation-list.tsx src/app/ranking/[categorySlug]/page.tsx src/app/search/page.tsx
git commit -m "feat: enhance empty state designs with icons and helpful text"
```

---

### Task 8: Final Build Verification and CLAUDE.md Update

**Files:**
- Modify: `CLAUDE.md`

**Step 1: Run full build**

Run: `npm run build`
Expected: PASS with all routes

**Step 2: Update CLAUDE.md with new patterns**

Add to the architecture section a note about the AI auto-trigger and the category icon system. Update the data model section to reflect `userName` on recommendations and `icon` on categories.

**Step 3: Commit all changes**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md with MVP polishing patterns"
```

---

## Task Dependency Graph

```
Task 1 (Types) ─┬─> Task 2 (userName denorm) ──> Task 3 (RecommendationCard)
                 ├─> Task 4 (Duplicate prevention)
                 ├─> Task 5 (AI trigger)
                 ├─> Task 6 (Category icons)
                 └─> Task 7 (Empty states) ──> Task 8 (Final verification)
```

Tasks 2-7 depend on Task 1 but are independent of each other. Task 8 depends on all others.
