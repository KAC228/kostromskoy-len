import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/products";
import { getColorHex } from "@/lib/colorChips";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSIjZjNmZWY4Ii8+PC9zdmc+";

export function ProductCard({ product }: { product: Product }) {
  const hasMarketplace = product.wbUrl || product.ozonUrl;
  const colors = product.colors?.slice(0, 5) ?? [];
  const extraColors = (product.colors?.length ?? 0) - colors.length;

  return (
    <article className="group flex flex-col overflow-hidden surface-card shadow-card transition-all duration-200 hover:border-sage-300 hover:shadow-lift">
      <Link
        href={`/product/${product.slug}`}
        className="relative aspect-[3/4] overflow-hidden bg-linen-100"
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        {product.inStore && (
          <span className="badge-store absolute bottom-3 left-3">В магазине</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5 transition-colors group-hover:bg-linen-50/50">
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-serif text-lg text-linen-900 group-hover:text-sage-800 transition">
            {product.name}
          </h3>
        </Link>
        <p className="mt-2 text-sm text-linen-600 line-clamp-2 leading-relaxed">
          {product.shortDescription}
        </p>
        {colors.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5" aria-label="Доступные цвета">
            {colors.map((color) => (
              <span
                key={color}
                className="h-4 w-4 rounded-full border border-white shadow-sm"
                style={{ backgroundColor: getColorHex(color) }}
                title={color}
              />
            ))}
            {extraColors > 0 && (
              <span className="text-[10px] text-linen-400">+{extraColors}</span>
            )}
          </div>
        )}
        <div className="mt-4 flex items-baseline justify-between gap-2">
          <p className="font-medium text-linen-800 tabular-nums">
            от {product.priceFrom.toLocaleString("ru-RU")} ₽
          </p>
          {hasMarketplace && <span className="badge-marketplace shrink-0">WB · Ozon</span>}
        </div>
        <Link
          href={`/product/${product.slug}`}
          className="mt-auto pt-4 text-sm link-underline"
        >
          Подробнее →
        </Link>
      </div>
    </article>
  );
}
