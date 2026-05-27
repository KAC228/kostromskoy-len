import { ProductCard } from "./ProductCard";
import type { Product } from "@/data/products";

export function FeaturedProducts({ items }: { items: Product[] }) {
  if (items.length === 0) return null;

  const [hero, ...rest] = items;

  return (
    <div className="mt-10 grid gap-4 sm:gap-6 lg:grid-cols-12">
      {hero && (
        <div className="lg:col-span-5">
          <ProductCard product={hero} variant="featured" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:col-span-7 lg:grid-cols-2">
        {rest.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </div>
  );
}
