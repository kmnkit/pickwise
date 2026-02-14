import { Timestamp } from "firebase/firestore";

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
  aiSummaryUpdatedAt: Timestamp | null;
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
  userName: string;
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
