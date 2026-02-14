import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import type { Category } from "@/types";

export async function searchCategories(searchQuery: string): Promise<Category[]> {
  // Firestore doesn't support full-text search natively.
  // For MVP, fetch all categories and filter client-side.
  // For production, use Algolia or Typesense.
  const snapshot = await getDocs(
    query(collection(db, "categories"), orderBy("productCount", "desc"))
  );

  const normalizedQuery = searchQuery.toLowerCase().trim();

  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() } as Category))
    .filter(
      (cat) =>
        cat.name.toLowerCase().includes(normalizedQuery) ||
        cat.tags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
    );
}
