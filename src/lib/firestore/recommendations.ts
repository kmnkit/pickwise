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
import { getDb } from "../firebase";
import type { Recommendation } from "@/types";

export async function getRecommendationsByProduct(
  productId: string,
  maxResults = 20
): Promise<Recommendation[]> {
  const snapshot = await getDocs(
    query(
      collection(getDb(), "recommendations"),
      where("productId", "==", productId),
      orderBy("isVerified", "desc"),
      orderBy("likes", "desc"),
      limit(maxResults)
    )
  );
  return snapshot.docs.map(
    (d) => ({ id: d.id, ...d.data() } as Recommendation)
  );
}

export async function hasUserRecommended(
  productId: string,
  userId: string
): Promise<boolean> {
  const snapshot = await getDocs(
    query(
      collection(getDb(), "recommendations"),
      where("productId", "==", productId),
      where("userId", "==", userId)
    )
  );
  return !snapshot.empty;
}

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

export async function likeRecommendation(recommendationId: string): Promise<void> {
  const recRef = doc(getDb(), "recommendations", recommendationId);
  await updateDoc(recRef, { likes: increment(1) });
}
