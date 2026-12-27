'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES } from '@/lib/site-config';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

function CatalogContent() {
  const { products } = useStore();
  const searchParams = useSearchParams();

  const initialCat = searchParams.get('cat') || 'all';
  const initialMode = searchParams.get('mode') || 'all';

  const [category, setCategory] = useState<string>(initialCat);
  const [mode, setMode] = useState<string>(initialMode);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');
  const [visibleCount, setVisibleCount] = useState(24);

  useEffect(() => {
    const cat = searchParams.get('cat');
    const m = searchParams.get('mode');
    if (cat) setCategory(cat);
    if (m) setMode(m);
  }, [searchParams]);

  const filtered = useMemo(() => {
    let list = products;
    if (category !== 'all') {
      list = list.filter((p) => p.category === category);
    }
    if (mode === 'instant' || mode === 'confirm') {
      list = list.filter((p) => p.fulfillment === mode);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.vkCategory.toLowerCase().includes(q)
      );
    }
    if (sort === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sort === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, category, mode, query, sort]);

  const shown = filtered.slice(0, visibleCount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Каталог «Дом да Лён»</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">
          Натуральный текстиль из Костромы
        </h1>
        <p className="text-sm text-muted max-w-2xl">
          Одеяла, подушки и ключевое постельное бельё доступны к мгновенному заказу. Изделия из
          зала магазина оформляются с быстрым подтверждением наличия на полке.
        </p>
      </div>

      {/* Чипсы категорий */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-5">
        <button
          type="button"
          onClick={() => {
            setCategory('all');
            setVisibleCount(24);
          }}
          className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
            category === 'all'
              ? 'bg-ink text-milk border-ink'
              : 'bg-milk text-ink border-sand hover:bg-oat'
          }`}
        >
          Все ({products.length})
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => {
              setCategory(c.slug);
              setVisibleCount(24);
            }}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              category === c.slug
                ? 'bg-ink text-milk border-ink'
                : 'bg-milk text-ink border-sand hover:bg-oat'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Поиск, формат покупки, сортировка */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-8">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(24);
            }}
            placeholder="Поиск по названию, размеру, ткани..."
            className="w-full pl-10 pr-9 py-2.5 rounded-btn bg-milk border border-sand text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-terracotta"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              aria-label="Очистить поиск"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="md:col-span-4 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-muted shrink-0 hidden sm:block" />
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setVisibleCount(24);
            }}
            className="w-full py-2.5 px-3 rounded-btn bg-milk border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
          >
            <option value="all">Все форматы наличия</option>
            <option value="instant">В наличии (оплата сразу)</option>
            <option value="confirm">Из зала магазина (с подтверждением)</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="w-full py-2.5 px-3 rounded-btn bg-milk border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
          >
            <option value="popular">По умолчанию</option>
            <option value="price-asc">Сначала дешевле</option>
            <option value="price-desc">Сначала дороже</option>
          </select>
        </div>
      </div>

      {/* Результаты */}
      <p className="text-xs text-muted mb-4">Найдено товаров: {filtered.length}</p>

      {shown.length === 0 ? (
        <div className="rounded-card bg-milk border border-sand p-10 text-center space-y-3">
          <p className="font-serif text-2xl text-ink">Ничего не нашлось</p>
          <p className="text-sm text-muted">Попробуйте изменить запрос или сбросить фильтры.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setMode('all');
              setQuery('');
            }}
            className="px-5 py-2.5 rounded-btn bg-terracotta text-milk text-sm font-medium"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {shown.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {visibleCount < filtered.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 24)}
                className="px-8 py-3 rounded-btn bg-milk border border-sand hover:bg-oat text-sm font-medium text-ink transition-colors"
              >
                Показать ещё ({filtered.length - visibleCount} осталось)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-muted">
          Загружаем каталог...
        </div>
      }
    >
      <CatalogContent />
    </Suspense>
  );
}
