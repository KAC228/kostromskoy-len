'use client';

import React, { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/context/StoreContext';
import { ProductDetailClient } from '@/components/ProductDetailClient';

function CustomProductInner() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || '';
  const { allProducts } = useStore();

  const product = useMemo(
    () => allProducts.find((p) => p.id === id),
    [allProducts, id]
  );

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-ink">Товар не найден</h1>
        <p className="text-sm text-muted">
          Возможно, этот товар был создан в другом браузере или удалён.
        </p>
        <Link
          href="/catalog"
          className="inline-block px-5 py-2.5 rounded-btn bg-terracotta text-milk text-sm font-medium"
        >
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  return <ProductDetailClient baseProduct={product} />;
}

export default function CustomProductPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-muted">
          Загрузка товара...
        </div>
      }
    >
      <CustomProductInner />
    </Suspense>
  );
}
