/**
 * Seed script for PickWise.
 *
 * Usage:
 *   1. Set up Firebase project and update .env.local
 *   2. Run: npx tsx scripts/seed.ts
 *
 * This creates sample categories and products for local testing.
 */

import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Initialize with default credentials (requires GOOGLE_APPLICATION_CREDENTIALS env var)
initializeApp();

const db = getFirestore();

const categories = [
  {
    name: "컴팩트 카메라",
    slug: "compact-camera",
    icon: "camera",
    tags: ["입문용", "여행용", "브이로그"],
    productCount: 3,
  },
  {
    name: "무선 이어폰",
    slug: "wireless-earbuds",
    icon: "headphones",
    tags: ["가성비", "노이즈캔슬링", "운동용"],
    productCount: 3,
  },
  {
    name: "전자책 리더기",
    slug: "ebook-reader",
    icon: "book-open",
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
