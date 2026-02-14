# PickWise MVP Polishing Design

**Date**: 2026-02-14
**Status**: Approved
**Scope**: User Trust, AI Activation, Visual Enhancement

## Context

PickWise의 핵심 기능(5개 페이지, AI API, 인증, Firestore CRUD)과 글래스모피즘 디자인이 완성된 상태. 이 폴리싱은 MVP를 "잘 만들어진 프로덕트"로 끌어올리기 위한 마무리 작업.

## Section 1: User Trust Enhancement

### 1.1 Recommender Name Display

추천 생성 시 `userName` 필드를 recommendation 문서에 비정규화하여 저장. 추가 Firestore 쿼리 불필요.

**Changes**:
- `createRecommendation()`: `userName: user.displayName` 필드 추가
- `Recommendation` 타입: `userName?: string` 필드 추가
- `RecommendationCard`: Avatar 옆에 사용자 이름 표시, fallback은 "익명 사용자"

### 1.2 Receipt Verification Details

인증된 추천에 구매 상세 정보(날짜, 매장명) 표시.

**Changes**:
- `RecommendationCard`: `recommendation.receiptData` 존재 시 "구매일: YYYY-MM-DD · 매장: 매장명" 서브텍스트 표시
- Glass 스타일의 작은 디테일 영역

### 1.3 Duplicate Recommendation Prevention UI

이미 추천한 제품의 버튼 상태 변경.

**Changes**:
- `RecommendButton`: 마운트 시 `hasUserRecommended()` 호출
- 이미 추천한 경우: "이미 추천하셨습니다" 비활성화 버튼 (CheckCircle 아이콘)
- 비로그인 사용자: 기존 동작 유지

## Section 2: AI Feature Activation

### 2.1 Auto AI Summary Generation

추천 생성 후 조건 충족 시 AI 요약 자동 생성.

**Trigger Conditions**:
- `verifiedRecommendCount >= 3`
- AND (`aiSummary` 미존재 OR `aiSummaryUpdatedAt` 이후 인증 추천 2개 이상 추가)

**Implementation**:
- `createRecommendation()` 완료 후 조건 체크
- 조건 충족 시 `/api/generate-summary` fire-and-forget 호출
- 유저 응답 차단하지 않음 (백그라운드 처리)

### 2.2 Best Review Auto-Selection

AI 요약 생성 시 베스트 한줄평도 함께 선정.

**Logic**:
- `/api/generate-summary` 엔드포인트에서 추천 목록 중 likes가 가장 높은 인증 추천을 `bestReview`로 선정
- `product` 문서에 `bestReview: { text, userName }` 업데이트

### 2.3 Summary Regeneration Tracking

**New Field**: `product.aiSummaryUpdatedAt: Timestamp`
- AI 요약 생성/갱신 시 타임스탬프 기록
- 재생성 조건 판단에 사용

## Section 3: Visual Enhancement

### 3.1 Category Icon System

카테고리별 Lucide 아이콘 매핑.

**Changes**:
- `Category` 타입: `icon?: string` 필드 추가
- 아이콘 매핑 유틸: `lib/category-icons.ts` - 아이콘 이름 → Lucide 컴포넌트
- `CategoryGrid`: 아이콘 + 텍스트 조합으로 카드 렌더링
- seed 데이터에 icon 필드 추가

### 3.2 Product Card Thumbnail

ProductCard에 카테고리 아이콘 기반 플레이스홀더 표시.

**Changes**:
- Product 타입에 `imageUrl?: string` 활용 (이미 존재할 수 있음)
- imageUrl 존재 시 이미지, 없으면 카테고리 아이콘으로 fallback
- 글래스 스타일 48x48 썸네일 영역

### 3.3 Empty State Design

빈 상태를 시각적으로 개선.

**Changes**:
- 제품 없음: `PackageOpen` 아이콘 + "아직 등록된 제품이 없습니다" + CTA
- 추천 없음: `MessageSquare` 아이콘 + "첫 번째 추천을 남겨보세요!" + CTA
- 검색 결과 없음: `SearchX` 아이콘 + "검색 결과가 없습니다" + 제안 링크

## Files Affected

| File | Changes |
|------|---------|
| `src/types/index.ts` | `Recommendation.userName`, `Category.icon`, `Product.aiSummaryUpdatedAt` |
| `src/lib/firestore/recommendations.ts` | `createRecommendation()` - userName 저장, AI 트리거 |
| `src/lib/category-icons.ts` | NEW - 아이콘 매핑 유틸 |
| `src/components/product/recommendation-card.tsx` | 이름, 영수증 상세, 아바타 |
| `src/components/product/recommend-button.tsx` | 중복 체크 상태 |
| `src/components/home/category-grid.tsx` | 아이콘 표시 |
| `src/components/product/product-card.tsx` | 썸네일 영역 |
| `src/components/product/recommendation-list.tsx` | 빈 상태 개선 |
| `src/app/ranking/[categorySlug]/page.tsx` | 빈 상태 개선 |
| `src/app/search/page.tsx` | 빈 상태 개선 |
| `src/app/api/generate-summary/route.ts` | bestReview 로직, aiSummaryUpdatedAt |
| `scripts/seed.ts` | icon 필드 추가 |

## Success Criteria

- [ ] 추천 카드에 작성자 이름이 표시됨
- [ ] 인증 추천에 구매일/매장 상세 정보 표시
- [ ] 이미 추천한 제품의 버튼이 비활성화됨
- [ ] 인증 추천 3개 이상 시 AI 요약이 자동 생성됨
- [ ] 베스트 한줄평이 자동 선정됨
- [ ] 카테고리에 아이콘이 표시됨
- [ ] 빈 상태가 아이콘+문구로 개선됨
- [ ] `npm run build` 성공
