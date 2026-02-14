# PickWise Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a shopping decision-helper PWA where users browse community-ranked products and contribute verified purchase recommendations.

**Architecture:** Next.js 15 App Router with Firebase backend (Firestore, Auth, Storage). Gemini API handles receipt OCR verification and review summarization. Glassmorphism UI with Tailwind CSS + shadcn/ui. Deployed on Vercel.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Firebase (Auth/Firestore/Storage), @google/genai (Gemini 2.0 Flash), next-pwa

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `.env.local.example`, `.gitignore`

**Step 1: Create Next.js project with TypeScript and Tailwind**

Run:
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```

Expected: Project scaffolded with `src/app/` directory structure.

**Step 2: Install core dependencies**

Run:
```bash
npm install firebase @google/genai next-pwa
npm install -D @types/node
```

**Step 3: Install shadcn/ui**

Run:
```bash
npx shadcn@latest init -d
```

Select: New York style, Zinc base color, CSS variables.

**Step 4: Add commonly needed shadcn components**

Run:
```bash
npx shadcn@latest add button card input dialog toast badge tabs separator avatar dropdown-menu sheet
```

**Step 5: Create `.env.local.example`**

```env
# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Gemini
GEMINI_API_KEY=
```

**Step 6: Update `.gitignore` to include `.env.local`**

Verify `.env.local` is already in `.gitignore` (create-next-app adds it). If not, add it.

**Step 7: Commit**

```bash
git add -A
git commit -m "설정: Next.js 15 프로젝트 초기 설정 (Tailwind, shadcn/ui, Firebase, Gemini)"
```

---

### Task 2: Firebase Configuration

**Files:**
- Create: `src/lib/firebase.ts`
- Create: `firestore.rules`
- Create: `storage.rules`
- Create: `firebase.json`

**Step 1: Create Firebase client config**

Create `src/lib/firebase.ts`:

```typescript
import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
```

**Step 2: Create Firestore security rules**

Create `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() {
      return request.auth != null;
    }

    function isGoogleUser() {
      return isAuthenticated()
        && request.auth.token.firebase.sign_in_provider == 'google.com';
    }

    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }

    // Categories: public read, admin write (console only for MVP)
    match /categories/{categoryId} {
      allow read: if true;
      allow write: if false;
    }

    // Products: public read, admin write (console only for MVP)
    match /products/{productId} {
      allow read: if true;
      allow write: if false;
    }

    // Recommendations: public read, Google users write own
    match /recommendations/{recommendationId} {
      allow read: if true;
      allow create: if isGoogleUser()
        && request.resource.data.userId == request.auth.uid;
      allow update, delete: if isOwner(resource.data.userId);
    }

    // Users: public read profile, own write
    match /users/{userId} {
      allow read: if true;
      allow create, update: if isOwner(userId);
    }

    // Product suggestions: Google users can create
    match /suggestions/{suggestionId} {
      allow read: if false;
      allow create: if isGoogleUser();
    }
  }
}
```

**Step 3: Create Storage security rules**

Create `storage.rules`:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /users/{userId}/receipts/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.auth.uid == userId
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/(jpeg|png)');
    }
  }
}
```

**Step 4: Create `firebase.json`**

```json
{
  "firestore": {
    "rules": "firestore.rules"
  },
  "storage": {
    "rules": "storage.rules"
  }
}
```

**Step 5: Commit**

```bash
git add src/lib/firebase.ts firestore.rules storage.rules firebase.json
git commit -m "설정: Firebase 클라이언트 설정 및 보안 규칙 추가"
```

---

### Task 3: TypeScript Type Definitions

**Files:**
- Create: `src/types/index.ts`

**Step 1: Define all data types**

Create `src/types/index.ts`:

```typescript
import { Timestamp } from "firebase/firestore";

export interface Category {
  id: string;
  name: string;
  slug: string;
  tags: string[];
  productCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProductSpecs {
  price?: number;
  [key: string]: string | number | boolean | undefined;
}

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
  bestReview: {
    text: string;
    userId: string;
    displayName: string;
  } | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ReceiptData {
  productName: string;
  date: string;
  store: string;
}

export interface Recommendation {
  id: string;
  productId: string;
  userId: string;
  reason: string;
  isVerified: boolean;
  receiptImageUrl: string | null;
  receiptData: ReceiptData | null;
  likes: number;
  createdAt: Timestamp;
}

export interface User {
  id: string;
  displayName: string;
  photoUrl: string;
  authProvider: "google" | "anonymous";
  recommendCount: number;
  verifiedCount: number;
  createdAt: Timestamp;
}

export interface Suggestion {
  id: string;
  productName: string;
  categoryId: string;
  userId: string;
  reason: string;
  createdAt: Timestamp;
}
```

**Step 2: Commit**

```bash
git add src/types/index.ts
git commit -m "기능: TypeScript 타입 정의 추가 (Category, Product, Recommendation, User)"
```

---

### Task 4: Authentication System

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/contexts/auth-context.tsx`
- Create: `src/components/auth/login-button.tsx`
- Create: `src/components/auth/user-menu.tsx`

**Step 1: Create auth helper functions**

Create `src/lib/auth.ts`:

```typescript
import {
  signInAnonymously,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  linkWithPopup,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";
import type { User } from "@/types";

const googleProvider = new GoogleAuthProvider();

export async function signInAsAnonymous() {
  const result = await signInAnonymously(auth);
  return result.user;
}

export async function signInWithGoogle() {
  const currentUser = auth.currentUser;

  // If anonymous user, link with Google account
  if (currentUser?.isAnonymous) {
    try {
      const result = await linkWithPopup(currentUser, googleProvider);
      await createOrUpdateUserDoc(result.user);
      return result.user;
    } catch (error: unknown) {
      const firebaseError = error as { code?: string };
      // If account already exists, sign in directly
      if (firebaseError.code === "auth/credential-already-in-use") {
        const result = await signInWithPopup(auth, googleProvider);
        await createOrUpdateUserDoc(result.user);
        return result.user;
      }
      throw error;
    }
  }

  const result = await signInWithPopup(auth, googleProvider);
  await createOrUpdateUserDoc(result.user);
  return result.user;
}

export async function signOut() {
  await firebaseSignOut(auth);
}

async function createOrUpdateUserDoc(firebaseUser: import("firebase/auth").User) {
  const userRef = doc(db, "users", firebaseUser.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const userData: Omit<User, "id"> = {
      displayName: firebaseUser.displayName || "Anonymous",
      photoUrl: firebaseUser.photoURL || "",
      authProvider: firebaseUser.isAnonymous ? "anonymous" : "google",
      recommendCount: 0,
      verifiedCount: 0,
      createdAt: serverTimestamp() as any,
    };
    await setDoc(userRef, userData);
  } else {
    await setDoc(
      userRef,
      {
        displayName: firebaseUser.displayName || userSnap.data().displayName,
        photoUrl: firebaseUser.photoURL || userSnap.data().photoUrl,
        authProvider: firebaseUser.isAnonymous ? "anonymous" : "google",
      },
      { merge: true }
    );
  }
}
```

**Step 2: Create AuthContext provider**

Create `src/contexts/auth-context.tsx`:

```tsx
"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { signInAsAnonymous } from "@/lib/auth";

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  isGoogleUser: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isGoogleUser: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        // Auto sign-in as anonymous
        const anonUser = await signInAsAnonymous();
        setUser(anonUser);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const isGoogleUser = user?.providerData.some(
    (p) => p.providerId === "google.com"
  ) ?? false;

  return (
    <AuthContext.Provider value={{ user, loading, isGoogleUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

**Step 3: Create LoginButton component**

Create `src/components/auth/login-button.tsx`:

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { useState } from "react";

export function LoginButton() {
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Login failed:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleLogin} disabled={loading} variant="outline">
      {loading ? "로그인 중..." : "Google로 로그인"}
    </Button>
  );
}
```

**Step 4: Create UserMenu component**

Create `src/components/auth/user-menu.tsx`:

```tsx
"use client";

import { useAuth } from "@/contexts/auth-context";
import { signOut } from "@/lib/auth";
import { LoginButton } from "./login-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenu() {
  const { user, loading, isGoogleUser } = useAuth();

  if (loading) return null;
  if (!isGoogleUser) return <LoginButton />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Avatar className="h-8 w-8">
          <AvatarImage src={user?.photoURL || ""} />
          <AvatarFallback>
            {user?.displayName?.charAt(0) || "U"}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="font-medium">
          {user?.displayName}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => signOut()}>
          로그아웃
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

**Step 5: Commit**

```bash
git add src/lib/auth.ts src/contexts/auth-context.tsx src/components/auth/
git commit -m "기능: 인증 시스템 구현 (Anonymous + Google 로그인, AuthContext)"
```

---

### Task 5: Global Layout & Glassmorphism Theme

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Create: `src/components/layout/header.tsx`
- Create: `src/components/layout/search-bar.tsx`
- Modify: `next.config.ts` (PWA setup)

**Step 1: Update global CSS for Glassmorphism**

Replace contents of `src/app/globals.css` — keep Tailwind directives, add:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 96.5%;       /* #F5F5F7 */
    --foreground: 0 0% 12%;
    --primary: 217 91% 53%;         /* #2563EB */
    --primary-foreground: 0 0% 100%;
    --verified-gold: 45 93% 47%;
    --verified-green: 142 76% 36%;
    /* ...keep existing shadcn variables... */
  }
}

@layer components {
  .glass-card {
    @apply backdrop-blur-lg bg-white/70 border border-white/40 rounded-2xl shadow-lg;
  }

  .glass-card-hover {
    @apply glass-card transition-all duration-200 hover:bg-white/80 hover:shadow-xl;
  }

  .badge-verified {
    @apply inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium
           bg-emerald-100 text-emerald-700 border border-emerald-200;
  }
}
```

**Step 2: Create Header component**

Create `src/components/layout/header.tsx`:

```tsx
import Link from "next/link";
import { UserMenu } from "@/components/auth/user-menu";

export function Header() {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-white/60 border-b border-white/40">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-primary">
          PickWise
        </Link>
        <UserMenu />
      </div>
    </header>
  );
}
```

**Step 3: Create SearchBar component**

Create `src/components/layout/search-bar.tsx`:

```tsx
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
        className={`pl-10 glass-card ${
          isLarge ? "h-14 text-lg rounded-2xl" : "h-10 rounded-xl"
        }`}
      />
    </form>
  );
}
```

**Step 4: Update root layout**

Replace `src/app/layout.tsx`:

```tsx
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth-context";
import { Header } from "@/components/layout/header";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PickWise - 실구매자 추천 쇼핑 가이드",
  description: "광고 없는 실구매자 인증 기반 쇼핑 추천 랭킹",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className={`${inter.className} bg-[#F5F5F7] min-h-screen`}>
        <AuthProvider>
          <Header />
          <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
```

**Step 5: Create PWA manifest**

Create `public/manifest.json`:

```json
{
  "name": "PickWise - 실구매자 추천 쇼핑 가이드",
  "short_name": "PickWise",
  "description": "광고 없는 실구매자 인증 기반 쇼핑 추천 랭킹",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#F5F5F7",
  "theme_color": "#2563EB",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

**Step 6: Install lucide-react for icons**

Run:
```bash
npm install lucide-react
```

**Step 7: Verify build passes**

Run:
```bash
npm run build
```

Expected: Build succeeds with no errors.

**Step 8: Commit**

```bash
git add -A
git commit -m "기능: 글로벌 레이아웃 및 Glassmorphism 테마 적용 (Header, SearchBar, PWA)"
```

---

### Task 6: Firestore Data Access Layer

**Files:**
- Create: `src/lib/firestore/categories.ts`
- Create: `src/lib/firestore/products.ts`
- Create: `src/lib/firestore/recommendations.ts`

**Step 1: Create category data access**

Create `src/lib/firestore/categories.ts`:

```typescript
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Category } from "@/types";

const categoriesRef = collection(db, "categories");

export async function getCategories(): Promise<Category[]> {
  const snapshot = await getDocs(
    query(categoriesRef, orderBy("productCount", "desc"))
  );
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Category));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const snapshot = await getDocs(
    query(categoriesRef, where("slug", "==", slug))
  );
  if (snapshot.empty) return null;
  const doc = snapshot.docs[0];
  return { id: doc.id, ...doc.data() } as Category;
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const docSnap = await getDoc(doc(db, "categories", id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Category;
}
```

**Step 2: Create product data access**

Create `src/lib/firestore/products.ts`:

```typescript
import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Product } from "@/types";

const productsRef = collection(db, "products");

export async function getProductsByCategory(
  categoryId: string,
  maxResults = 20
): Promise<Product[]> {
  const snapshot = await getDocs(
    query(
      productsRef,
      where("categoryId", "==", categoryId),
      orderBy("verifiedRecommendCount", "desc"),
      limit(maxResults)
    )
  );
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
}

export async function getProductById(id: string): Promise<Product | null> {
  const docSnap = await getDoc(doc(db, "products", id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Product;
}

export async function getTopProducts(maxResults = 10): Promise<Product[]> {
  const snapshot = await getDocs(
    query(
      productsRef,
      orderBy("verifiedRecommendCount", "desc"),
      limit(maxResults)
    )
  );
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
}
```

**Step 3: Create recommendation data access**

Create `src/lib/firestore/recommendations.ts`:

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
  updateDoc,
  increment,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import type { Recommendation } from "@/types";

const recommendationsRef = collection(db, "recommendations");

export async function getRecommendationsByProduct(
  productId: string,
  maxResults = 20
): Promise<Recommendation[]> {
  const snapshot = await getDocs(
    query(
      recommendationsRef,
      where("productId", "==", productId),
      orderBy("isVerified", "desc"),
      orderBy("likes", "desc"),
      limit(maxResults)
    )
  );
  return snapshot.docs.map(
    (doc) => ({ id: doc.id, ...doc.data() } as Recommendation)
  );
}

export async function hasUserRecommended(
  productId: string,
  userId: string
): Promise<boolean> {
  const snapshot = await getDocs(
    query(
      recommendationsRef,
      where("productId", "==", productId),
      where("userId", "==", userId)
    )
  );
  return !snapshot.empty;
}

export async function createRecommendation(data: {
  productId: string;
  userId: string;
  reason: string;
  isVerified: boolean;
  receiptImageUrl: string | null;
  receiptData: { productName: string; date: string; store: string } | null;
}): Promise<string> {
  const docRef = await addDoc(recommendationsRef, {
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

export async function likeRecommendation(recommendationId: string): Promise<void> {
  const recRef = doc(db, "recommendations", recommendationId);
  await updateDoc(recRef, { likes: increment(1) });
}
```

**Step 4: Commit**

```bash
git add src/lib/firestore/
git commit -m "기능: Firestore 데이터 접근 레이어 (categories, products, recommendations)"
```

---

### Task 7: Home Page

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/components/home/category-grid.tsx`
- Create: `src/components/home/trending-products.tsx`
- Create: `src/components/product/product-card.tsx`

**Step 1: Create ProductCard component**

Create `src/components/product/product-card.tsx`:

```tsx
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/types";

export function ProductCard({
  product,
  rank,
}: {
  product: Product;
  rank?: number;
}) {
  const verifiedRatio =
    product.recommendCount > 0
      ? Math.round(
          (product.verifiedRecommendCount / product.recommendCount) * 100
        )
      : 0;

  return (
    <Link href={`/product/${product.id}`}>
      <div className="glass-card-hover p-4 flex gap-4">
        {rank && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
            {rank}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold truncate">{product.name}</h3>
            <span className="text-xs text-muted-foreground">{product.brand}</span>
          </div>
          {product.aiSummary && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {product.aiSummary}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2">
            <span className="text-xs text-muted-foreground">
              추천 {product.recommendCount}
            </span>
            {product.verifiedRecommendCount > 0 && (
              <Badge variant="secondary" className="badge-verified">
                실구매 {verifiedRatio}%
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
```

**Step 2: Create CategoryGrid component**

Create `src/components/home/category-grid.tsx`:

```tsx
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
```

**Step 3: Create TrendingProducts component**

Create `src/components/home/trending-products.tsx`:

```tsx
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
```

**Step 4: Create Home page**

Replace `src/app/page.tsx`:

```tsx
import { SearchBar } from "@/components/layout/search-bar";
import { CategoryGrid } from "@/components/home/category-grid";
import { TrendingProducts } from "@/components/home/trending-products";
import { getCategories } from "@/lib/firestore/categories";
import { getTopProducts } from "@/lib/firestore/products";

export default async function HomePage() {
  const [categories, topProducts] = await Promise.all([
    getCategories(),
    getTopProducts(5),
  ]);

  return (
    <div className="space-y-8">
      {/* Hero Search */}
      <section className="py-8 text-center space-y-4">
        <h1 className="text-3xl font-bold">
          무엇을 살지 고민될 때
        </h1>
        <p className="text-muted-foreground">
          실구매자들의 인증된 추천으로 최적의 선택을 도와드립니다
        </p>
        <div className="max-w-xl mx-auto">
          <SearchBar size="large" />
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">인기 카테고리</h2>
          <CategoryGrid categories={categories} />
        </section>
      )}

      {/* Trending */}
      {topProducts.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">지금 뜨는 추천</h2>
          <TrendingProducts products={topProducts} />
        </section>
      )}
    </div>
  );
}
```

**Step 5: Verify build passes**

Run:
```bash
npm run build
```

**Step 6: Commit**

```bash
git add -A
git commit -m "기능: 홈 페이지 구현 (검색, 카테고리 그리드, 트렌딩 제품)"
```

---

### Task 8: Ranking Page

**Files:**
- Create: `src/app/ranking/[categorySlug]/page.tsx`

**Step 1: Create ranking page**

Create `src/app/ranking/[categorySlug]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import Link from "next/link";
import { SearchBar } from "@/components/layout/search-bar";
import { ProductCard } from "@/components/product/product-card";
import { getCategoryBySlug } from "@/lib/firestore/categories";
import { getProductsByCategory } from "@/lib/firestore/products";
import { Badge } from "@/components/ui/badge";

interface RankingPageProps {
  params: Promise<{ categorySlug: string }>;
}

export default async function RankingPage({ params }: RankingPageProps) {
  const { categorySlug } = await params;
  const category = await getCategoryBySlug(categorySlug);
  if (!category) notFound();

  const products = await getProductsByCategory(category.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{category.name} 랭킹</h1>
        <div className="flex gap-2 mt-2">
          {category.tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      <SearchBar />

      <div className="space-y-3">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} rank={index + 1} />
        ))}
      </div>

      {products.length === 0 && (
        <div className="glass-card p-8 text-center text-muted-foreground">
          아직 등록된 제품이 없습니다.
        </div>
      )}

      {/* Suggest product CTA */}
      <div className="glass-card p-6 text-center">
        <p className="text-muted-foreground mb-3">찾으시는 제품이 없나요?</p>
        <Link
          href={`/suggest?category=${category.id}`}
          className="text-primary font-medium hover:underline"
        >
          새 제품 등록 요청하기
        </Link>
      </div>
    </div>
  );
}
```

**Step 2: Commit**

```bash
git add src/app/ranking/
git commit -m "기능: 카테고리별 랭킹 페이지 구현"
```

---

### Task 9: Product Detail Page

**Files:**
- Create: `src/app/product/[productId]/page.tsx`
- Create: `src/components/product/recommendation-list.tsx`
- Create: `src/components/product/recommendation-card.tsx`
- Create: `src/components/product/recommend-button.tsx`

**Step 1: Create RecommendationCard**

Create `src/components/product/recommendation-card.tsx`:

```tsx
"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThumbsUp } from "lucide-react";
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
          <AvatarFallback className="text-xs">U</AvatarFallback>
        </Avatar>
        {recommendation.isVerified && (
          <Badge className="badge-verified">실구매 인증</Badge>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {recommendation.createdAt?.toDate?.()
            ? new Date(recommendation.createdAt.toDate()).toLocaleDateString("ko-KR")
            : ""}
        </span>
      </div>
      <p className="text-sm leading-relaxed">{recommendation.reason}</p>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLike}
        className={liked ? "text-primary" : "text-muted-foreground"}
      >
        <ThumbsUp className="h-3.5 w-3.5 mr-1" />
        {likes}
      </Button>
    </div>
  );
}
```

**Step 2: Create RecommendationList**

Create `src/components/product/recommendation-list.tsx`:

```tsx
import { RecommendationCard } from "./recommendation-card";
import type { Recommendation } from "@/types";

export function RecommendationList({
  recommendations,
}: {
  recommendations: Recommendation[];
}) {
  if (recommendations.length === 0) {
    return (
      <div className="glass-card p-6 text-center text-muted-foreground">
        아직 추천이 없습니다. 첫 번째 추천을 남겨보세요!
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

**Step 3: Create RecommendButton**

Create `src/components/product/recommend-button.tsx`:

```tsx
"use client";

import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { MessageSquarePlus } from "lucide-react";

export function RecommendButton({ productId }: { productId: string }) {
  const { isGoogleUser } = useAuth();
  const router = useRouter();

  async function handleClick() {
    if (!isGoogleUser) {
      await signInWithGoogle();
    }
    router.push(`/recommend/${productId}`);
  }

  return (
    <Button onClick={handleClick} className="w-full" size="lg">
      <MessageSquarePlus className="h-4 w-4 mr-2" />
      이 제품 추천하기
    </Button>
  );
}
```

**Step 4: Create Product Detail page**

Create `src/app/product/[productId]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { getProductById } from "@/lib/firestore/products";
import { getRecommendationsByProduct } from "@/lib/firestore/recommendations";
import { getCategoryById } from "@/lib/firestore/categories";
import { RecommendationList } from "@/components/product/recommendation-list";
import { RecommendButton } from "@/components/product/recommend-button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

interface ProductPageProps {
  params: Promise<{ productId: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { productId } = await params;
  const product = await getProductById(productId);
  if (!product) notFound();

  const [recommendations, category] = await Promise.all([
    getRecommendationsByProduct(productId),
    getCategoryById(product.categoryId),
  ]);

  const verifiedRatio =
    product.recommendCount > 0
      ? Math.round(
          (product.verifiedRecommendCount / product.recommendCount) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      {category && (
        <div className="text-sm text-muted-foreground">
          <Link href={`/ranking/${category.slug}`} className="hover:underline">
            {category.name}
          </Link>
          <span className="mx-2">/</span>
          <span>{product.name}</span>
        </div>
      )}

      {/* Product Header */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">{product.name}</h1>
          <p className="text-muted-foreground">{product.brand}</p>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm">추천 {product.recommendCount}개</span>
          {product.verifiedRecommendCount > 0 && (
            <Badge className="badge-verified">
              실구매 인증 {verifiedRatio}%
            </Badge>
          )}
        </div>

        {/* AI Summary */}
        {product.aiSummary && (
          <div className="bg-primary/5 rounded-xl p-4">
            <h3 className="text-sm font-medium text-primary mb-1">
              AI 핵심 요약
            </h3>
            <p className="text-sm leading-relaxed">{product.aiSummary}</p>
          </div>
        )}

        {/* Best Review */}
        {product.bestReview && (
          <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
            <h3 className="text-sm font-medium text-amber-700 mb-1">
              베스트 한줄평
            </h3>
            <p className="text-sm">&ldquo;{product.bestReview.text}&rdquo;</p>
          </div>
        )}

        {/* Specs */}
        {Object.keys(product.specs).length > 0 && (
          <>
            <Separator />
            <div>
              <h3 className="text-sm font-medium mb-2">주요 스펙</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(product.specs).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-muted-foreground">{key}</span>
                    <span className="font-medium">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Recommend CTA */}
      <RecommendButton productId={productId} />

      {/* Recommendations */}
      <section>
        <h2 className="text-lg font-semibold mb-3">
          추천 ({recommendations.length})
        </h2>
        <RecommendationList recommendations={recommendations} />
      </section>
    </div>
  );
}
```

**Step 5: Verify build passes**

Run:
```bash
npm run build
```

**Step 6: Commit**

```bash
git add -A
git commit -m "기능: 제품 상세 페이지 구현 (AI 요약, 추천 목록, 스펙)"
```

---

### Task 10: Recommendation Form with Receipt Upload

**Files:**
- Create: `src/app/recommend/[productId]/page.tsx`
- Create: `src/components/recommend/recommend-form.tsx`
- Create: `src/lib/storage.ts`

**Step 1: Create storage helper**

Create `src/lib/storage.ts`:

```typescript
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase";

export async function uploadReceiptImage(
  userId: string,
  file: File
): Promise<string> {
  const timestamp = Date.now();
  const extension = file.name.split(".").pop();
  const path = `users/${userId}/receipts/${timestamp}.${extension}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
  });

  return getDownloadURL(storageRef);
}
```

**Step 2: Create RecommendForm component**

Create `src/components/recommend/recommend-form.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Upload, Camera, X, Loader2 } from "lucide-react";
import { uploadReceiptImage } from "@/lib/storage";
import {
  createRecommendation,
  hasUserRecommended,
} from "@/lib/firestore/recommendations";
import { useToast } from "@/hooks/use-toast";
import type { Product, ReceiptData } from "@/types";

export function RecommendForm({ product }: { product: Product }) {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [reason, setReason] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "파일 크기 초과", description: "5MB 이하의 이미지를 선택해주세요.", variant: "destructive" });
      return;
    }

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      toast({ title: "지원하지 않는 형식", description: "JPEG 또는 PNG 이미지만 가능합니다.", variant: "destructive" });
      return;
    }

    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  }

  function removeReceipt() {
    setReceiptFile(null);
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptPreview(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !reason.trim()) return;

    setSubmitting(true);
    try {
      // Check duplicate
      const alreadyRecommended = await hasUserRecommended(product.id, user.uid);
      if (alreadyRecommended) {
        toast({ title: "이미 추천하셨습니다", description: "같은 제품은 한 번만 추천할 수 있습니다.", variant: "destructive" });
        setSubmitting(false);
        return;
      }

      let receiptImageUrl: string | null = null;
      let receiptData: ReceiptData | null = null;
      let isVerified = false;

      // Upload receipt and verify via OCR
      if (receiptFile) {
        receiptImageUrl = await uploadReceiptImage(user.uid, receiptFile);

        // Call OCR API route
        const ocrResponse = await fetch("/api/verify-receipt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: receiptImageUrl,
            productName: product.name,
          }),
        });

        if (ocrResponse.ok) {
          const ocrResult = await ocrResponse.json();
          isVerified = ocrResult.verified;
          receiptData = ocrResult.receiptData;
        }
      }

      await createRecommendation({
        productId: product.id,
        userId: user.uid,
        reason: reason.trim(),
        isVerified,
        receiptImageUrl,
        receiptData,
      });

      toast({
        title: isVerified ? "인증된 추천 완료!" : "추천 완료!",
        description: isVerified
          ? "실구매 인증 뱃지가 부여되었습니다."
          : "추천이 등록되었습니다.",
      });

      router.push(`/product/${product.id}`);
      router.refresh();
    } catch (error) {
      console.error("Recommendation failed:", error);
      toast({ title: "오류 발생", description: "잠시 후 다시 시도해주세요.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Product info */}
      <div className="glass-card p-4">
        <h2 className="font-semibold">{product.name}</h2>
        <p className="text-sm text-muted-foreground">{product.brand}</p>
      </div>

      {/* Reason */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          추천 이유 <span className="text-destructive">*</span>
        </label>
        <Textarea
          placeholder="이 제품을 추천하는 이유를 200자 이내로 작성해주세요"
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, 200))}
          maxLength={200}
          rows={4}
          className="glass-card"
        />
        <p className="text-xs text-muted-foreground text-right">
          {reason.length}/200
        </p>
      </div>

      {/* Receipt upload */}
      <div className="space-y-2">
        <label className="text-sm font-medium">
          영수증 인증 <Badge variant="secondary" className="ml-1">선택</Badge>
        </label>
        <p className="text-xs text-muted-foreground">
          영수증을 업로드하면 실구매 인증 뱃지를 받을 수 있습니다.
        </p>

        {receiptPreview ? (
          <div className="relative glass-card p-2 inline-block">
            <img
              src={receiptPreview}
              alt="영수증 미리보기"
              className="max-h-48 rounded-lg"
            />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
              onClick={removeReceipt}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ) : (
          <label className="glass-card-hover flex flex-col items-center justify-center p-8 cursor-pointer">
            <div className="flex gap-2 mb-2">
              <Camera className="h-5 w-5 text-muted-foreground" />
              <Upload className="h-5 w-5 text-muted-foreground" />
            </div>
            <span className="text-sm text-muted-foreground">
              영수증 촬영 또는 파일 선택
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Submit */}
      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={!reason.trim() || submitting}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            처리 중...
          </>
        ) : (
          "추천 등록하기"
        )}
      </Button>
    </form>
  );
}
```

**Step 3: Create Recommend page**

Create `src/app/recommend/[productId]/page.tsx`:

```tsx
import { notFound, redirect } from "next/navigation";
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
```

**Step 4: Add shadcn textarea component if not yet installed**

Run:
```bash
npx shadcn@latest add textarea
```

**Step 5: Commit**

```bash
git add -A
git commit -m "기능: 추천하기 페이지 구현 (추천 이유 작성 + 영수증 업로드)"
```

---

### Task 11: Gemini OCR API Route

**Files:**
- Create: `src/app/api/verify-receipt/route.ts`

**Step 1: Create OCR verification API route**

Create `src/app/api/verify-receipt/route.ts`:

```typescript
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, productName } = await request.json();

    if (!imageUrl || !productName) {
      return NextResponse.json(
        { error: "imageUrl and productName are required" },
        { status: 400 }
      );
    }

    // Fetch the image and convert to base64
    const imageResponse = await fetch(imageUrl);
    const imageBuffer = await imageResponse.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString("base64");
    const mimeType = imageResponse.headers.get("content-type") || "image/jpeg";

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
            {
              text: `이 영수증 또는 결제 내역 이미지를 분석해주세요.

다음 정보를 JSON 형식으로 추출해주세요:
1. productName: 구매한 제품명 (없으면 null)
2. date: 구매 날짜 (YYYY-MM-DD 형식, 없으면 null)
3. store: 구매처 이름 (없으면 null)
4. verified: "${productName}"과 영수증의 제품이 동일하거나 매우 유사한 제품인지 (true/false)

JSON만 반환해주세요. 마크다운 코드블록 없이 순수 JSON만 응답해주세요.`,
            },
          ],
        },
      ],
    });

    const text = response.text || "";

    // Parse JSON from response
    let receiptData;
    let verified = false;

    try {
      const cleaned = text.replace(/```json\n?|\n?```/g, "").trim();
      receiptData = JSON.parse(cleaned);
      verified = receiptData.verified === true;
    } catch {
      return NextResponse.json({
        verified: false,
        receiptData: null,
        error: "OCR parsing failed",
      });
    }

    return NextResponse.json({
      verified,
      receiptData: {
        productName: receiptData.productName || null,
        date: receiptData.date || null,
        store: receiptData.store || null,
      },
    });
  } catch (error) {
    console.error("Receipt verification error:", error);
    return NextResponse.json(
      { verified: false, receiptData: null, error: "Verification failed" },
      { status: 500 }
    );
  }
}
```

**Step 2: Verify build passes**

Run:
```bash
npm run build
```

**Step 3: Commit**

```bash
git add src/app/api/verify-receipt/route.ts
git commit -m "기능: Gemini OCR 영수증 검증 API 라우트 구현"
```

---

### Task 12: AI Review Summary API Route

**Files:**
- Create: `src/app/api/generate-summary/route.ts`

**Step 1: Create summary generation API route**

Create `src/app/api/generate-summary/route.ts`:

```typescript
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(request: NextRequest) {
  try {
    const { productName, recommendations } = await request.json();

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

    const response = await ai.models.generateContent({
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

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("Summary generation error:", error);
    return NextResponse.json(
      { error: "Summary generation failed" },
      { status: 500 }
    );
  }
}
```

**Step 2: Commit**

```bash
git add src/app/api/generate-summary/route.ts
git commit -m "기능: Gemini AI 리뷰 요약 생성 API 라우트 구현"
```

---

### Task 13: Search Functionality

**Files:**
- Create: `src/app/search/page.tsx`
- Create: `src/lib/firestore/search.ts`

**Step 1: Create search data access**

Create `src/lib/firestore/search.ts`:

```typescript
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import type { Category } from "@/types";

export async function searchCategories(searchQuery: string): Promise<Category[]> {
  // Firestore doesn't support full-text search natively.
  // For MVP, fetch all categories and filter client-side.
  // For production, use Algolia or Typesense.
  const snapshot = await getDocs(
    query(collection(db, "categories"), orderBy("productCount", "desc"))
  );

  const normalizedQuery = searchQuery.toLowerCase().trim();

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() } as Category))
    .filter(
      (cat) =>
        cat.name.toLowerCase().includes(normalizedQuery) ||
        cat.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
    );
}
```

**Step 2: Create search results page**

Create `src/app/search/page.tsx`:

```tsx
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
```

**Step 3: Commit**

```bash
git add src/app/search/ src/lib/firestore/search.ts
git commit -m "기능: 검색 페이지 구현 (카테고리 이름/태그 기반 필터링)"
```

---

### Task 14: Product Suggestion Page

**Files:**
- Create: `src/app/suggest/page.tsx`
- Create: `src/components/suggest/suggest-form.tsx`

**Step 1: Create SuggestForm component**

Create `src/components/suggest/suggest-form.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { signInWithGoogle } from "@/lib/auth";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export function SuggestForm({ categoryId }: { categoryId?: string }) {
  const { user, isGoogleUser } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [productName, setProductName] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isGoogleUser) {
      await signInWithGoogle();
      return;
    }

    if (!user || !productName.trim()) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, "suggestions"), {
        productName: productName.trim(),
        categoryId: categoryId || "",
        userId: user.uid,
        reason: reason.trim(),
        createdAt: serverTimestamp(),
      });

      toast({
        title: "등록 요청 완료",
        description: "검토 후 제품이 추가됩니다. 감사합니다!",
      });

      router.push("/");
    } catch (error) {
      console.error("Suggestion failed:", error);
      toast({ title: "오류 발생", description: "잠시 후 다시 시도해주세요.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">
          제품명 <span className="text-destructive">*</span>
        </label>
        <Input
          placeholder="예: Sony Alpha 7C II"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="glass-card"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium">추천 이유 (선택)</label>
        <Textarea
          placeholder="이 제품을 왜 후보에 추가하고 싶으신가요?"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className="glass-card"
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={!productName.trim() || submitting}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            처리 중...
          </>
        ) : !isGoogleUser ? (
          "Google로 로그인하고 등록하기"
        ) : (
          "제품 등록 요청하기"
        )}
      </Button>
    </form>
  );
}
```

**Step 2: Create Suggest page**

Create `src/app/suggest/page.tsx`:

```tsx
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
```

**Step 3: Commit**

```bash
git add src/app/suggest/ src/components/suggest/
git commit -m "기능: 제품 등록 요청 페이지 구현"
```

---

### Task 15: Seed Data & Local Testing

**Files:**
- Create: `scripts/seed.ts`

**Step 1: Create seed script for initial test data**

Create `scripts/seed.ts`:

```typescript
/**
 * Seed script for PickWise.
 *
 * Usage:
 *   1. Set up Firebase project and update .env.local
 *   2. Run: npx tsx scripts/seed.ts
 *
 * This creates sample categories and products for local testing.
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Initialize with default credentials (requires GOOGLE_APPLICATION_CREDENTIALS env var)
// Or use: initializeApp({ projectId: "your-project-id" });
initializeApp();

const db = getFirestore();

const categories = [
  {
    name: "컴팩트 카메라",
    slug: "compact-camera",
    tags: ["입문용", "여행용", "브이로그"],
    productCount: 3,
  },
  {
    name: "무선 이어폰",
    slug: "wireless-earbuds",
    tags: ["가성비", "노이즈캔슬링", "운동용"],
    productCount: 3,
  },
  {
    name: "전자책 리더기",
    slug: "ebook-reader",
    tags: ["독서", "가성비", "프리미엄"],
    productCount: 2,
  },
];

const products = [
  // Compact cameras
  {
    categorySlug: "compact-camera",
    name: "Sony ZV-1 II",
    brand: "Sony",
    imageUrl: "",
    specs: { price: 850000, sensor: "1인치", weight: "292g", video: "4K" },
    recommendCount: 45,
    verifiedRecommendCount: 32,
    aiSummary: "브이로그와 일상 촬영에 최적화된 컴팩트 카메라. 자동 초점이 빠르고 피부 톤 보정이 자연스러움. 배터리 수명이 다소 짧은 것이 단점.",
    bestReview: { text: "여행용으로 이것만한 게 없어요. 가볍고 화질 좋고 AF 미쳤음", userId: "user1", displayName: "여행러" },
  },
  {
    categorySlug: "compact-camera",
    name: "Fujifilm X100VI",
    brand: "Fujifilm",
    imageUrl: "",
    specs: { price: 2190000, sensor: "APS-C", weight: "521g", video: "6.2K" },
    recommendCount: 38,
    verifiedRecommendCount: 28,
    aiSummary: "필름 시뮬레이션과 레트로 디자인이 매력적인 프리미엄 컴팩트. 화질과 색감이 뛰어나지만 가격이 높고 품귀현상이 심함.",
    bestReview: { text: "색감 하나로 모든 게 용서됨. 후지 색감은 진짜 다름", userId: "user2", displayName: "사진가" },
  },
  {
    categorySlug: "compact-camera",
    name: "Ricoh GR IIIx",
    brand: "Ricoh",
    imageUrl: "",
    specs: { price: 1100000, sensor: "APS-C", weight: "262g", focal: "40mm" },
    recommendCount: 25,
    verifiedRecommendCount: 18,
    aiSummary: "주머니에 들어가는 APS-C 카메라. 스냅 촬영에 최적이며 40mm 화각이 자연스러움. AF 속도가 느린 편.",
    bestReview: { text: "매일 주머니에 넣고 다니는 유일한 카메라", userId: "user3", displayName: "스냅러" },
  },
  // Wireless earbuds
  {
    categorySlug: "wireless-earbuds",
    name: "Apple AirPods Pro 2",
    brand: "Apple",
    imageUrl: "",
    specs: { price: 359000, anc: "있음", battery: "6시간", waterproof: "IPX4" },
    recommendCount: 62,
    verifiedRecommendCount: 48,
    aiSummary: "아이폰 사용자에게 최고의 선택. 노이즈캔슬링 성능과 공간 음향이 우수. 안드로이드에서는 기능 제한이 있음.",
    bestReview: { text: "아이폰 쓰면 그냥 이거 사세요. 고민할 필요 없음", userId: "user4", displayName: "애플러" },
  },
  {
    categorySlug: "wireless-earbuds",
    name: "Sony WF-1000XM5",
    brand: "Sony",
    imageUrl: "",
    specs: { price: 359000, anc: "있음", battery: "8시간", waterproof: "IPX4" },
    recommendCount: 41,
    verifiedRecommendCount: 30,
    aiSummary: "업계 최고 수준의 노이즈캔슬링. 음질이 뛰어나고 LDAC 코덱 지원. 터치 오작동이 가끔 발생하는 점이 아쉬움.",
    bestReview: { text: "노캔 성능은 이게 최고. 지하철에서 아무것도 안 들림", userId: "user5", displayName: "음악러" },
  },
  {
    categorySlug: "wireless-earbuds",
    name: "Samsung Galaxy Buds3 Pro",
    brand: "Samsung",
    imageUrl: "",
    specs: { price: 289000, anc: "있음", battery: "7시간", waterproof: "IP57" },
    recommendCount: 28,
    verifiedRecommendCount: 20,
    aiSummary: "갤럭시 생태계와의 완벽한 연동. 착용감이 편하고 통화 품질이 좋음. 음질은 소니 대비 약간 부족하다는 의견도.",
    bestReview: { text: "갤럭시 유저면 연동이 너무 편하고 통화 품질이 좋아요", userId: "user6", displayName: "갤럭시유저" },
  },
  // E-book readers
  {
    categorySlug: "ebook-reader",
    name: "Kindle Paperwhite (2024)",
    brand: "Amazon",
    imageUrl: "",
    specs: { price: 189000, display: "7인치 E-ink", storage: "16GB", waterproof: "IPX8" },
    recommendCount: 35,
    verifiedRecommendCount: 25,
    aiSummary: "가장 대중적인 전자책 리더기. 방수 기능과 긴 배터리가 장점. 한국 전자책 스토어 호환에 제약이 있을 수 있음.",
    bestReview: { text: "독서량이 3배는 늘었어요. 눈도 안 아프고 최고", userId: "user7", displayName: "책벌레" },
  },
  {
    categorySlug: "ebook-reader",
    name: "리디페이퍼 프로",
    brand: "Ridi",
    imageUrl: "",
    specs: { price: 249000, display: "7.8인치 E-ink", storage: "32GB", waterproof: "없음" },
    recommendCount: 22,
    verifiedRecommendCount: 15,
    aiSummary: "한국 전자책 생태계에 최적화. 리디북스 연동이 편리하고 화면이 큼. 방수 미지원과 다소 느린 반응속도가 단점.",
    bestReview: { text: "리디북스 헤비유저면 이게 답. 한국어 전자책은 이게 최고", userId: "user8", displayName: "리디유저" },
  },
];

async function seed() {
  console.log("Seeding categories...");

  const categoryIdMap: Record<string, string> = {};

  for (const cat of categories) {
    const ref = await db.collection("categories").add({
      ...cat,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    categoryIdMap[cat.slug] = ref.id;
    console.log(`  Created category: ${cat.name} (${ref.id})`);
  }

  console.log("\nSeeding products...");

  for (const prod of products) {
    const categoryId = categoryIdMap[prod.categorySlug];
    const { categorySlug, ...productData } = prod;
    const ref = await db.collection("products").add({
      ...productData,
      categoryId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log(`  Created product: ${prod.name} (${ref.id})`);
  }

  console.log("\nSeed complete!");
}

seed().catch(console.error);
```

**Step 2: Install firebase-admin as dev dependency**

Run:
```bash
npm install -D firebase-admin tsx
```

**Step 3: Commit**

```bash
git add scripts/seed.ts
git commit -m "설정: 초기 테스트 데이터 시드 스크립트 추가"
```

---

### Task 16: Final Build Verification & PWA Config

**Files:**
- Modify: `next.config.ts`

**Step 1: Configure next-pwa in next.config.ts**

Update `next.config.ts`:

```typescript
import type { NextConfig } from "next";
import withPWAInit from "next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {};

export default withPWA(nextConfig);
```

**Step 2: Add PWA files to .gitignore**

Append to `.gitignore`:

```
# PWA
public/sw.js
public/workbox-*.js
public/sw.js.map
public/workbox-*.js.map
```

**Step 3: Create placeholder PWA icons**

Run:
```bash
mkdir -p public/icons
```

Note: Replace with actual icons before production. For now, create simple placeholder files.

**Step 4: Run full build**

Run:
```bash
npm run build
```

Expected: Build succeeds with no errors.

**Step 5: Run dev server and verify**

Run:
```bash
npm run dev
```

Open `http://localhost:3000` — verify the home page renders with the Glassmorphism style.

**Step 6: Commit**

```bash
git add -A
git commit -m "설정: PWA 설정 완료 및 최종 빌드 검증"
```

---

## Summary

| Task | Description | Key Files |
|------|-------------|-----------|
| 1 | Project scaffolding | `package.json`, `next.config.ts` |
| 2 | Firebase configuration | `src/lib/firebase.ts`, `firestore.rules` |
| 3 | TypeScript types | `src/types/index.ts` |
| 4 | Authentication | `src/lib/auth.ts`, `src/contexts/auth-context.tsx` |
| 5 | Layout & Glassmorphism | `src/app/layout.tsx`, `globals.css`, Header, SearchBar |
| 6 | Firestore data layer | `src/lib/firestore/*.ts` |
| 7 | Home page | `src/app/page.tsx`, CategoryGrid, TrendingProducts |
| 8 | Ranking page | `src/app/ranking/[categorySlug]/page.tsx` |
| 9 | Product detail page | `src/app/product/[productId]/page.tsx` |
| 10 | Recommendation form | `src/app/recommend/[productId]/page.tsx` |
| 11 | OCR API route | `src/app/api/verify-receipt/route.ts` |
| 12 | Summary API route | `src/app/api/generate-summary/route.ts` |
| 13 | Search page | `src/app/search/page.tsx` |
| 14 | Product suggestion | `src/app/suggest/page.tsx` |
| 15 | Seed data | `scripts/seed.ts` |
| 16 | PWA & final verification | `next.config.ts`, PWA manifest |
