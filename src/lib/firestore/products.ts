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
