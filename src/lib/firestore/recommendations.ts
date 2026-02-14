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

export async function likeRecommendation(recommendationId: string): Promise<void> {
  const recRef = doc(getDb(), "recommendations", recommendationId);
  await updateDoc(recRef, { likes: increment(1) });
}
