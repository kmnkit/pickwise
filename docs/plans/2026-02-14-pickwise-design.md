# PickWise 설계 문서

> 쇼핑 의사결정 보조 웹앱 — 실구매자 인증 기반 추천 랭킹 서비스

## 1. 플랫폼 & 기술 스택

### 플랫폼 결정: Next.js PWA

- 웹앱 + PWA (모바일 홈화면 설치 가능)
- 코드베이스 1개로 데스크탑/모바일 모두 커버
- 앱스토어 심사 불필요, 빠른 출시 가능
- 오프라인 모드 제외 (실시간 데이터 조회 서비스 특성)

### 기술 스택

| 영역 | 기술 | 이유 |
|------|------|------|
| 프레임워크 | Next.js 15 (App Router) | SSR/SEO 지원, Vercel 무료 배포 |
| 스타일링 | Tailwind CSS + shadcn/ui | 빠른 UI 개발, 디자인 시안 없이도 깔끔한 결과물 |
| 상태관리 | React 기본 (useState/useContext) | MVP 규모에 충분 |
| 인증 | Firebase Auth (Anonymous + Google) | 비로그인 자유 열람 + 추천 시 Google 로그인 |
| DB | Firestore | 실시간 업데이트, 스키마리스로 빠른 개발 |
| 파일 저장 | Firebase Storage | 영수증 이미지 저장 |
| AI | Gemini API (`@google/genai`, gemini-2.0-flash) | OCR(영수증 검증) + 리뷰 요약 |
| 배포 | Vercel | Next.js 최적, 무료 티어로 MVP 충분 |
| PWA | next-pwa | 모바일 홈화면 설치 |

### 아키텍처

```
┌─────────────────────────────────────────────┐
│              사용자 (브라우저/PWA)              │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│           Next.js App (Vercel 배포)           │
│  ┌────────────┐ ┌────────────┐ ┌──────────┐ │
│  │  Pages/     │ │  API Routes│ │  PWA     │ │
│  │  Components │ │  (서버)     │ │  Config  │ │
│  └────────────┘ └─────┬──────┘ └──────────┘ │
└───────────────────────┼─────────────────────┘
                        │
        ┌───────────────┼───────────────┐
        ▼               ▼               ▼
┌──────────────┐ ┌────────────┐ ┌──────────────┐
│  Firestore   │ │  Firebase  │ │  Firebase    │
│  (DB)        │ │  Auth      │ │  Storage     │
└──────────────┘ └────────────┘ └──────────────┘
                        │
                ┌───────▼──────┐
                │  Gemini API  │
                │  - OCR       │
                │  - 리뷰 요약  │
                └──────────────┘
```

## 2. 데이터 모델 (Firestore)

```
categories/{categoryId}
  - name: string              // "컴팩트 카메라"
  - slug: string              // "compact-camera"
  - tags: string[]            // ["입문용", "가성비", "전문가용"]
  - productCount: number
  - createdAt, updatedAt: timestamp

products/{productId}
  - categoryId: string
  - name: string              // "Sony ZV-1 II"
  - brand: string
  - imageUrl: string
  - specs: map                // { price, weight, ... }
  - recommendCount: number           // 전체 추천 수
  - verifiedRecommendCount: number   // 인증된 추천 수
  - aiSummary: string                // AI 생성 200자 요약
  - bestReview: map                  // { text, userId }
  - createdAt, updatedAt: timestamp

recommendations/{recommendationId}
  - productId: string
  - userId: string
  - reason: string            // 200자 이내 추천 이유
  - isVerified: boolean       // 영수증 인증 여부
  - receiptImageUrl: string
  - receiptData: map          // { productName, date, store }
  - likes: number
  - createdAt: timestamp

users/{userId}
  - displayName: string
  - photoUrl: string
  - authProvider: "google" | "anonymous"
  - recommendCount: number
  - verifiedCount: number
  - createdAt: timestamp
```

### 핵심 설계 원칙
- 랭킹 계산: `verifiedRecommendCount` 가중치 > `recommendCount`
- 비정규화: products에 추천 수를 직접 저장 (Firestore 집계 비용 절감)
- 1인 1추천: 동일 제품에 사용자당 1회만 추천 가능

## 3. 페이지 구조 & 사용자 흐름

### 페이지 구성

| 페이지 | 경로 | 설명 |
|--------|------|------|
| 홈 | `/` | 검색바 + 인기 카테고리 + 최근 뜨는 랭킹 |
| 랭킹 | `/ranking/[categorySlug]` | 카테고리별 제품 순위 리스트 |
| 제품 상세 | `/product/[productId]` | AI 요약 + 추천 목록 + 스펙 |
| 추천하기 | `/recommend/[productId]` | 추천 이유 작성 + 영수증 업로드 |
| 제품 등록 요청 | `/suggest` | 새 제품 후보 등록 폼 |

### 사용자 흐름

```
홈 (/)
 ├─ 검색 입력 → 카테고리 매칭 → 랭킹 페이지
 │   └─ 제품 클릭 → 제품 상세
 │       ├─ "추천하기" → Google 로그인 → 추천 폼
 │       │   └─ 영수증 업로드 (선택) → OCR → 인증
 │       └─ AI 요약 / 베스트 리뷰 확인
 ├─ 인기 카테고리 클릭 → 랭킹 페이지
 └─ "찾으시는 제품이 없나요?" → 제품 등록 요청
```

### 인증 흐름

- 비로그인(Anonymous): 검색, 랭킹, 상세 조회 자유
- 추천하기 시: Google 로그인 필수
- 영수증 업로드: 선택 사항 (업로드 시 인증 뱃지 부여)

## 4. UI 디자인

### 스타일: Glassmorphism

- 배경: 단색 (밝은 그레이 `#F5F5F7` 또는 화이트), 그라데이션 사용 금지
- 카드: `backdrop-blur-lg bg-white/70 border border-white/40 rounded-2xl shadow-lg`
- 인증 뱃지: 골드/그린 글로우 효과로 실구매자 강조
- 포인트 컬러: 블루 계열 단색 (`#2563EB`)으로 신뢰감 표현
- 톤앤매너: 깔끔함, 신뢰감, 미니멀리즘

## 5. AI 통합 (Gemini API)

### 5.1 영수증 OCR 검증

- 모델: `gemini-2.0-flash`
- 흐름: 이미지 업로드 → Storage 저장 → API Route에서 Gemini Vision 호출 → 제품명/날짜/구매처 추출 → 제품 매칭 검증
- 실패 처리: "영수증을 인식하지 못했습니다" + 재시도 안내

### 5.2 리뷰 요약

- 모델: `gemini-2.0-flash`
- 인증된 추천 이유를 우선 반영하여 200자 장단점 요약 생성
- 갱신 주기: 인증 추천 5개 누적될 때마다 재생성

### 5.3 보안

- Gemini API 호출은 Next.js API Routes (서버 사이드)에서만 실행
- API Key는 환경변수(`GEMINI_API_KEY`)로 관리

## 6. 보안

### Firestore Security Rules

- 읽기: 모든 사용자 (Anonymous 포함)
- 추천 쓰기: Google 로그인 사용자만
- 추천 수정/삭제: 본인만
- 제품 등록 요청: 로그인 사용자만
- 제품/카테고리 수정: 관리자만 (MVP는 Firestore 콘솔)

### 영수증 이미지 보안

- Storage Rules: 본인 경로(`users/{userId}/receipts/`)만 쓰기 가능
- 이미지 최대 5MB, JPEG/PNG만 허용

### 기타

- 동일 제품 1인 1추천 제한
- 네트워크 오류 시 Toast 알림 + 자동 재시도

## 7. MVP 범위

### 포함

- 검색 + 카테고리 매칭
- 제품 랭킹 (인증 추천 가중치)
- 추천하기 (200자 이유 작성)
- 영수증 인증 (Gemini OCR)
- AI 리뷰 요약
- Google 로그인 + Anonymous Auth
- PWA (홈화면 설치)

### 제외 (이후 단계)

- 어뷰징 방지 시스템
- 관리자 대시보드
- 최저가 비교/구매 링크
- 푸시 알림
- 오프라인 모드
- 카테고리 큐레이션 자동화
