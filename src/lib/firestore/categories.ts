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
  const d = snapshot.docs[0];
  return { id: d.id, ...d.data() } as Category;
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const docSnap = await getDoc(doc(db, "categories", id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Category;
}
