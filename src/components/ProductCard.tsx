'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types/catalog';
import { assetPath } from '@/lib/paths';
import { BASE_CATALOG } from '@/lib/catalog';
import { formatPrice } from '@/lib/shipping';
import { useStore } from '@/context/StoreContext';

const STATIC_IDS = new Set(BASE_CATALOG.map((p) => p.id));

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, openNotifyModal } = useStore();
  const isOutOfStock = product.stock === 0;
  const defaultSize = product.sizes[0] || { label: 'Стандарт', price: product.price };
  const defaultColor = product.colors?.[0];
  const variantLabel = defaultColor
    ? defaultSize.label === 'Стандарт'
      ? defaultColor
      : `${defaultSize.label} · ${defaultColor}`
    : defaultSize.label;
  const productHref = STATIC_IDS.has(product.id)
    ? `/product/${product.id}`
    : `/product/custom?id=${encodeURIComponent(product.id)}`;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) {
      openNotifyModal({
        productId: product.id,
        productName: product.name,
        sizeLabel: variantLabel,
      });
      return;
    }
    addToCart({
      productId: product.id,
      name: product.name,
      price: defaultSize.price || product.price,
      sizeLabel: variantLabel,
      quantity: 1,
      image: product.images[0],
      weightKg: product.weightKg,
      fulfillment: product.fulfillment,
    });
  };

  return (
    <Link href={productHref} className="group flex flex-col">
      <div className="relative aspect-[4/5] rounded-2xl bg-oat overflow-hidden">
        <img
          src={assetPath(product.images[0])}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ${
            isOutOfStock ? 'opacity-70' : ''
          }`}
        />
        {isOutOfStock && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-medium backdrop-blur-sm bg-milk/95 text-muted border border-sand">
            Товар закончился
          </span>
        )}
      </div>

      <div className="pt-3 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <p className="text-[11px] text-muted mb-0.5 truncate">{product.categoryLabel}</p>
          <h3 className="font-serif text-base sm:text-lg font-medium text-ink leading-snug line-clamp-2 min-h-[2.6rem] sm:min-h-[3rem] group-hover:text-terracotta transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-sand/70">
          <div className="min-w-0">
            <span className="text-sm sm:text-base font-semibold text-ink whitespace-nowrap">
              {formatPrice(defaultSize.price || product.price)}
            </span>
            {(product.sizes.length > 1 || (product.colors && product.colors.length > 0)) && (
              <span className="block text-[10px] sm:text-[11px] text-muted">
                {[
                  product.sizes.length > 1 ? `${product.sizes.length} разм.` : '',
                  product.colors && product.colors.length > 0
                    ? `${product.colors.length} расцв.`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={
              isOutOfStock
                ? `Уведомить о поступлении ${product.name}`
                : `Добавить ${product.name} в корзину`
            }
            className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] sm:min-h-[40px] rounded-xl text-xs font-medium transition-colors ${
              isOutOfStock
                ? 'bg-milk border border-sand text-ink hover:bg-oat'
                : 'bg-oat hover:bg-terracotta hover:text-milk text-ink'
            }`}
          >
            {isOutOfStock ? (
              <>
                <Bell className="w-3.5 h-3.5 shrink-0 text-terracotta" />
                <span className="hidden sm:inline">Уведомить</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">В корзину</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
}
