# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

PickWise is a shopping decision-helper PWA where users browse community-ranked products and contribute verified purchase recommendations. Rankings are weighted by receipt-verified purchases (Gemini OCR). Korean-language UI.

## Tech Stack

- **Framework**: Next.js 16 (App Router, NOT Pages Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **Auth**: Firebase Auth (Anonymous for browsing, Google for recommendations)
- **DB**: Firestore (denormalized counts on products)
- **Storage**: Firebase Storage (receipt images)
- **AI**: Gemini 2.0 Flash via `@google/genai` (NOT `@google/generative-ai`)
- **PWA**: next-pwa
- **Deploy**: Vercel

## Commands

```bash
npm run dev              # Development server
npm run build            # Production build (use as primary verification)
npm run lint             # ESLint
npx tsx scripts/seed.ts  # Seed test data (requires GOOGLE_APPLICATION_CREDENTIALS)
```

## Architecture

### Data Flow
- Gemini API calls happen **only** in API Routes (server-side), never client-side
- API Key (`GEMINI_API_KEY`) is server-only; Firebase config uses `NEXT_PUBLIC_` prefix

### Key Directories
```
src/app/                    # Next.js App Router pages and API routes
src/app/api/                # Server-side API routes (Gemini OCR, AI summary)
src/components/             # React components (auth/, layout/, product/, recommend/, suggest/, home/)
src/lib/                    # Firebase client, auth helpers, storage utils
src/lib/firestore/          # Firestore data access layer (categories, products, recommendations, search)
src/contexts/               # React Context (AuthContext)
src/types/                  # TypeScript type definitions
scripts/                    # Seed data utilities
docs/plans/                 # Design doc and implementation plan
```

### Routes
| Path | Purpose |
|------|---------|
| `/` | Home: search + popular categories + trending products |
| `/ranking/[categorySlug]` | Category product ranking |
| `/product/[productId]` | Product detail: AI summary + recommendations + specs |
| `/recommend/[productId]` | Recommendation form + receipt upload |
| `/suggest` | New product suggestion form |
| `/search?q=` | Search results (client-side category/tag filtering) |
| `/api/verify-receipt` | Gemini OCR receipt verification |
| `/api/generate-summary` | Gemini AI review summarization |

### Data Model (Firestore)
- `categories/{id}` - name, slug, tags, icon, productCount
- `products/{id}` - denormalized `recommendCount` and `verifiedRecommendCount` for ranking; `aiSummaryUpdatedAt` for regeneration tracking; `bestReview` for top verified review
- `recommendations/{id}` - 1 per user per product; `isVerified` from OCR; `userName` denormalized from auth
- `users/{id}` - created on auth, tracks recommend/verified counts
- `suggestions/{id}` - user-submitted product requests

### Ranking Logic
`verifiedRecommendCount` (weighted higher) > `recommendCount`. Products are ordered by `verifiedRecommendCount` descending.

### Auth Flow
Anonymous Auth auto-signs in for browsing. Google login required for recommendations. Anonymous accounts link to Google via `linkWithPopup`.

### AI Auto-Trigger
When a verified recommendation is created, `triggerAISummaryIfNeeded()` fires in the background:
- Requires `verifiedRecommendCount >= 3`
- Regenerates if no summary exists OR 2+ new verified recs since `aiSummaryUpdatedAt`
- Calls `/api/generate-summary` fire-and-forget (does not block user)
- API route uses Firebase Admin SDK to write `aiSummary`, `aiSummaryUpdatedAt`, and `bestReview` back to the product doc

### Category Icon System
- `src/lib/category-icons.tsx` maps icon name strings to Lucide React components
- Categories store `icon` field (e.g., "camera", "headphones", "book-open")
- Fallback icon: `Package` from lucide-react

## UI Design Rules

- **Style**: Glassmorphism on animated mesh gradient background
- **Background**: Cool blue mesh gradient (`#f0f4ff` base with animated blurred orbs in blue/indigo/sky)
- **Glass card**: Translucent `rgba(255,255,255,0.6)` + `backdrop-blur(16px)` + white border + inner glow shadow
- **Glass card strong**: `rgba(255,255,255,0.75)` + `backdrop-blur(24px)` for hero/important sections
- **Glass header**: `rgba(255,255,255,0.55)` + `backdrop-blur(20px) saturate(180%)`
- **Glass input**: `rgba(255,255,255,0.5)` + `backdrop-blur(8px)` with blue focus ring
- **Primary color**: `#2563EB` (blue)
- **Verified badge**: Glass green badge (`rgba(16,185,129,0.12)` + `backdrop-blur(4px)`)
- **CSS classes**: Use `.glass-card`, `.glass-card-hover`, `.glass-card-strong`, `.glass-header`, `.glass-input`, `.badge-verified` from globals.css
- **Design tokens**: All glassmorphism values defined as CSS variables (`--glass-bg`, `--glass-blur`, etc.) in `:root`
- **Accessibility**: `prefers-reduced-motion: reduce` disables mesh animations; text contrast 4.5:1+ maintained

## Important Constraints

- `@google/generative-ai` is **banned** - always use `@google/genai`
- Receipt images: max 5MB, JPEG/PNG only
- Recommendation reason: max 200 characters
- One recommendation per user per product
- Search is client-side filtering for MVP (no Algolia/Typesense yet)
- Products/categories are admin-managed via Firestore console (no admin UI in MVP)

## Gotchas

### Tailwind v4
- No `tailwind.config.ts` - all config via CSS `@theme` blocks in `globals.css`
- Uses oklch colors, not HSL
- `@apply` CANNOT reference custom classes from `@layer components` - inline styles instead

### Firebase + Next.js 16 Build
- Firebase client SDK must NOT initialize at module level (breaks build without env vars)
- Use lazy getter functions: `getDb()`, `getAuthInstance()`, `getStorageInstance()` from `@/lib/firebase`
- Server pages using Firestore need `export const dynamic = "force-dynamic"`
- Gemini API client must be lazily initialized inside handler functions, not at module level

### shadcn/ui
- `toast` component is deprecated - use `sonner` instead
- Import: `import { toast } from "sonner"`

### Firebase Admin SDK
- Used in `/api/generate-summary` for server-side Firestore writes
- Requires `@opentelemetry/api` package (peer dependency of `@google-cloud/firestore`)
- Env vars: `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY` (optional — summary still returns but won't persist without them)

### next-pwa + Next.js 16
- `@types/next-pwa` is incompatible - use local `src/types/next-pwa.d.ts` declaration
- Add `turbopack: {}` to nextConfig for compatibility

## Reference Documents

- Design: `docs/plans/2026-02-14-pickwise-design.md`
- Implementation plan: `docs/plans/2026-02-14-pickwise-implementation.md`
- MVP Polishing design: `docs/plans/2026-02-14-mvp-polishing-design.md`
- MVP Polishing plan: `docs/plans/2026-02-14-mvp-polishing-plan.md`
- PRD: `docs/PRD.md`
