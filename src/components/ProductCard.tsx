'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag, Sparkles, Store } from 'lucide-react';
import type { Product } from '@/types/catalog';
import { assetPath } from '@/lib/paths';
import { formatPrice } from '@/lib/shipping';
import { useStore } from '@/context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useStore();
  const isInstant = product.fulfillment === 'instant';
  const defaultSize = product.sizes[0] || { label: 'Стандарт', price: product.price };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({
      productId: product.id,
      name: product.name,
      price: defaultSize.price || product.price,
      sizeLabel: defaultSize.label,
      quantity: 1,
      image: product.images[0],
      weightKg: product.weightKg,
      fulfillment: product.fulfillment,
    });
  };

  return (
    <Link
      href={`/product/${product.id}`}
      className="group flex flex-col rounded-card bg-milk border border-sand/90 overflow-hidden hover:border-terracotta/50 transition-colors"
    >
      <div className="relative aspect-[4/5] bg-oat/50 overflow-hidden">
        <img
          src={assetPath(product.images[0])}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
        <span
          className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium backdrop-blur-sm ${
            isInstant
              ? 'bg-milk/90 text-sage border border-sage/30'
              : 'bg-milk/90 text-ink border border-sand'
          }`}
        >
          {isInstant ? (
            <>
              <Sparkles className="w-3 h-3" />
              <span>В наличии</span>
            </>
          ) : (
            <>
              <Store className="w-3 h-3 text-terracotta" />
              <span>Из зала магазина</span>
            </>
          )}
        </span>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted mb-1">
            {product.categoryLabel}
          </p>
          <h3 className="font-serif text-lg sm:text-xl font-medium text-ink leading-snug line-clamp-2 group-hover:text-terracotta transition-colors">
            {product.name}
          </h3>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-sand/60">
          <div>
            <span className="text-base sm:text-lg font-semibold text-ink">
              {formatPrice(defaultSize.price || product.price)}
            </span>
            {product.sizes.length > 1 && (
              <span className="block text-[11px] text-muted">
                {product.sizes.length} разм.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Добавить ${product.name} в корзину`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-btn bg-linen hover:bg-terracotta hover:text-milk border border-sand text-xs font-medium text-ink transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>В корзину</span>
          </button>
        </div>
      </div>
    </Link>
  );
}
