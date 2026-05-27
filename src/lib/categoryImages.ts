import type { CategoryId } from "@/data/categories";
import { products } from "@/data/products";

const FALLBACK =
  "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80";

export function getCategoryCoverImage(categoryId: CategoryId): string {
  return products.find((p) => p.category === categoryId)?.image ?? FALLBACK;
}
