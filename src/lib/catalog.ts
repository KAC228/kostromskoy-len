import rawCatalog from '@/data/catalog.json';
import { CATEGORIES } from '@/lib/site-config';
import type { CategorySlug, FulfillmentType, Product, ProductSize } from '@/types/catalog';

export const BASE_CATALOG: Product[] = rawCatalog as Product[];

export interface CatalogOverridePatch {
  name?: string;
  category?: CategorySlug;
  price?: number;
  stock?: number | null;
  fulfillment?: FulfillmentType;
  weightKg?: number;
  composition?: string;
  sizes?: ProductSize[];
  colors?: string[];
  description?: string;
  images?: string[];
  hidden?: boolean;
}

export type CatalogOverrides = Record<string, CatalogOverridePatch>;

const CATEGORY_LABEL_MAP: Record<CategorySlug, string> = CATEGORIES.reduce(
  (acc, c) => {
    acc[c.slug] = c.label;
    return acc;
  },
  {} as Record<CategorySlug, string>
);

export function getCategoryLabel(slug: CategorySlug): string {
  return CATEGORY_LABEL_MAP[slug] || 'Для дома и подарков';
}

export function applyOverrides(
  baseProducts: Product[],
  overrides: CatalogOverrides,
  customProducts: Product[] = [],
  includeHidden = false
): Product[] {
  const mergedBase = baseProducts.map((p) => {
    const ov = overrides?.[p.id];
    if (!ov) return p;

    const category = ov.category ?? p.category;
    const price = ov.price !== undefined ? ov.price : p.price;
    const sizes =
      ov.sizes && ov.sizes.length > 0
        ? ov.sizes
        : ov.price !== undefined && p.sizes.length === 1
          ? [{ ...p.sizes[0], price }]
          : p.sizes;

    return {
      ...p,
      name: ov.name !== undefined ? ov.name : p.name,
      category,
      categoryLabel: ov.category ? getCategoryLabel(category) : p.categoryLabel,
      price,
      sizes,
      colors: ov.colors !== undefined ? ov.colors : p.colors,
      composition: ov.composition !== undefined ? ov.composition : p.composition,
      description: ov.description !== undefined ? ov.description : p.description,
      images: ov.images && ov.images.length > 0 ? ov.images : p.images,
      weightKg: ov.weightKg !== undefined ? ov.weightKg : p.weightKg,
      stock: ov.stock !== undefined ? ov.stock : p.stock,
      fulfillment: ov.fulfillment !== undefined ? ov.fulfillment : p.fulfillment,
      hidden: ov.hidden !== undefined ? ov.hidden : p.hidden,
    };
  });

  const baseIds = new Set(mergedBase.map((p) => p.id));
  const extraCustom = customProducts
    .filter((cp) => !baseIds.has(cp.id))
    .map((cp) => {
      const ov = overrides?.[cp.id];
      const base = { ...cp, isCustom: true, categoryLabel: getCategoryLabel(cp.category) };
      if (!ov) return base;
      const category = ov.category ?? base.category;
      return {
        ...base,
        ...ov,
        category,
        categoryLabel: getCategoryLabel(category),
        sizes: ov.sizes && ov.sizes.length > 0 ? ov.sizes : base.sizes,
        images: ov.images && ov.images.length > 0 ? ov.images : base.images,
      };
    });

  const all = [...extraCustom, ...mergedBase];
  return includeHidden ? all : all.filter((p) => !p.hidden);
}

export function getProductById(
  id: string,
  overrides?: CatalogOverrides,
  customProducts?: Product[]
): Product | undefined {
  const found =
    customProducts?.find((p) => p.id === id) || BASE_CATALOG.find((p) => p.id === id);
  if (!found) return undefined;
  return overrides ? applyOverrides([found], overrides, [], true)[0] : found;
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
