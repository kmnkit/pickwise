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
import { getDb } from "../firebase";
import type { Product } from "@/types";

export async function getProductsByCategory(
  categoryId: string,
  maxResults = 20
): Promise<Product[]> {
  const snapshot = await getDocs(
    query(
      collection(getDb(), "products"),
      where("categoryId", "==", categoryId),
      orderBy("verifiedRecommendCount", "desc"),
      limit(maxResults)
    )
  );
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Product));
}

export async function getProductById(id: string): Promise<Product | null> {
  const docSnap = await getDoc(doc(getDb(), "products", id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Product;
}

export async function getTopProducts(maxResults = 10): Promise<Product[]> {
  const snapshot = await getDocs(
    query(
      collection(getDb(), "products"),
      orderBy("verifiedRecommendCount", "desc"),
      limit(maxResults)
    )
  );
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Product));
}
