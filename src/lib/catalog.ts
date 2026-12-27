import rawCatalog from '@/data/catalog.json';
import type { CategorySlug, Product } from '@/types/catalog';

export const BASE_CATALOG: Product[] = rawCatalog as Product[];

export type CatalogOverrides = Record<
  string,
  {
    price?: number;
    stock?: number | null;
    fulfillment?: 'instant' | 'confirm';
  }
>;

export function applyOverrides(
  products: Product[],
  overrides: CatalogOverrides
): Product[] {
  if (!overrides || Object.keys(overrides).length === 0) return products;
  return products.map((p) => {
    const ov = overrides[p.id];
    if (!ov) return p;
    const price = ov.price !== undefined ? ov.price : p.price;
    const sizes =
      ov.price !== undefined && p.sizes.length === 1
        ? [{ ...p.sizes[0], price }]
        : p.sizes;
    return {
      ...p,
      price,
      sizes,
      stock: ov.stock !== undefined ? ov.stock : p.stock,
      fulfillment: ov.fulfillment !== undefined ? ov.fulfillment : p.fulfillment,
    };
  });
}

export function getProductById(id: string, overrides?: CatalogOverrides): Product | undefined {
  const found = BASE_CATALOG.find((p) => p.id === id);
  if (!found) return undefined;
  return overrides ? applyOverrides([found], overrides)[0] : found;
}

export function getCategoryCounts(products: Product[]): Record<CategorySlug, number> {
  const counts: Record<CategorySlug, number> = {
    blankets: 0,
    pillows: 0,
    bedding: 0,
    plaids: 0,
    table: 0,
    towels: 0,
    kitchen: 0,
    home: 0,
  };
  for (const p of products) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  return counts;
}
