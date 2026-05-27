import Image from "next/image";
import Link from "next/link";
import { categories } from "@/data/categories";
import type { Product } from "@/data/products";
import { getColorHex } from "@/lib/colorChips";

const BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIiBmaWxsPSIjZjNmZWY4Ii8+PC9zdmc+";

export function ProductCard({
  product,
  variant = "default",
}: {
  product: Product;
  variant?: "default" | "featured";
}) {
  const hasMarketplace = product.wbUrl || product.ozonUrl;
  const colors = product.colors?.slice(0, 5) ?? [];
  const extraColors = (product.colors?.length ?? 0) - colors.length;
  const category = categories.find((c) => c.id === product.category);
  const isFeatured = variant === "featured";

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden surface-card shadow-card transition-all duration-200 hover:border-sage-300 hover:shadow-lift ${
        isFeatured ? "lg:min-h-[520px]" : ""
      }`}
    >
      <Link
        href={`/product/${product.slug}`}
        className={`relative overflow-hidden bg-linen-100 ${
          isFeatured ? "aspect-[3/4] lg:aspect-auto lg:flex-1 lg:min-h-[340px]" : "aspect-[3/4]"
        }`}
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          placeholder="blur"
          blurDataURL={BLUR_DATA_URL}
          className="object-cover transition duration-500 group-hover:brightness-[1.02]"
          sizes={
            isFeatured
              ? "(max-width: 1024px) 100vw, 40vw"
              : "(max-width: 768px) 100vw, 33vw"
          }
        />
        <div className="absolute inset-0 bg-gradient-to-t from-linen-900/50 via-transparent to-transparent opacity-80" />
        {category && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-linen-600 backdrop-blur-sm">
            {category.name}
          </span>
        )}
        {product.inStore && (
          <span className="badge-store absolute bottom-3 left-3">В магазине</span>
        )}
        {isFeatured && (
          <p className="absolute bottom-3 right-3 max-w-[60%] text-right font-serif text-lg text-white drop-shadow-sm">
            {product.name}
          </p>
        )}
      </Link>
      <div
        className={`flex flex-1 flex-col transition-colors group-hover:bg-linen-50/50 ${
          isFeatured ? "p-6 md:p-7" : "p-5"
        }`}
      >
        {!isFeatured && (
          <Link href={`/product/${product.slug}`}>
            <h3 className="font-serif text-lg text-linen-900 group-hover:text-sage-800 transition">
              {product.name}
            </h3>
          </Link>
        )}
        <p
          className={`text-linen-600 leading-relaxed ${
            isFeatured ? "mt-2 text-base line-clamp-3" : "mt-2 text-sm line-clamp-2"
          }`}
        >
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
          <p className={`tabular-nums text-linen-800 ${isFeatured ? "price-tag" : "font-medium"}`}>
            от {product.priceFrom.toLocaleString("ru-RU")} ₽
          </p>
          {hasMarketplace && <span className="badge-marketplace shrink-0">WB · Ozon</span>}
        </div>
        <Link
          href={`/product/${product.slug}`}
          className={`mt-auto link-underline ${isFeatured ? "pt-5 text-base" : "pt-4 text-sm"}`}
        >
          Подробнее →
        </Link>
      </div>
    </article>
  );
}
