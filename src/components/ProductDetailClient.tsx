'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  ChevronRight,
  MessageCircle,
  Send,
  ShoppingBag,
} from 'lucide-react';
import type { Product } from '@/types/catalog';
import { assetPath } from '@/lib/paths';
import { formatPrice } from '@/lib/shipping';
import { SITE_CONFIG } from '@/lib/site-config';
import { useStore } from '@/context/StoreContext';
import { DeliveryCalculator } from '@/components/DeliveryCalculator';
import { ProductCard } from '@/components/ProductCard';

export function ProductDetailClient({ baseProduct }: { baseProduct: Product }) {
  const { products, addToCart, openNotifyModal } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === baseProduct.id) || baseProduct,
    [products, baseProduct]
  );

  const [activeImage, setActiveImage] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [openAccordion, setOpenAccordion] = useState<'comp' | 'care' | 'delivery'>('comp');

  const activeSize = product.sizes[selectedSizeIdx] || product.sizes[0] || {
    label: 'Стандарт',
    price: product.price,
  };
  const colors = product.colors || [];
  const activeColor = colors[selectedColorIdx] || colors[0] || '';
  const variantLabel = activeColor
    ? activeSize.label === 'Стандарт'
      ? activeColor
      : `${activeSize.label} · ${activeColor}`
    : activeSize.label;
  const currentPrice = activeSize.price || product.price;
  const isOutOfStock = product.stock === 0;

  const relatedProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return product.relatedIds.map((id) => map.get(id)).filter(Boolean) as Product[];
  }, [products, product.relatedIds]);

  const handleAdd = () => {
    addToCart({
      productId: product.id,
      name: product.name,
      price: currentPrice,
      sizeLabel: variantLabel,
      quantity: 1,
      image: product.images[0],
      weightKg: product.weightKg,
      fulfillment: product.fulfillment,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Хлебные крошки */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted mb-6">
        <Link href="/" className="hover:text-ink">Главная</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/catalog" className="hover:text-ink">Каталог</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/catalog?cat=${product.category}`} className="hover:text-ink">
          {product.categoryLabel}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-ink truncate max-w-[220px] sm:max-w-md">{product.name}</span>
      </nav>

      {/* Основная сетка карточки */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Галерея и видео */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/5] rounded-card overflow-hidden bg-oat border border-sand">
            <img
              src={assetPath(product.images[activeImage] || product.images[0])}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2.5">
              {product.images.map((img, idx) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-square rounded-btn overflow-hidden border transition-colors ${
                    activeImage === idx ? 'border-terracotta ring-1 ring-terracotta' : 'border-sand'
                  }`}
                >
                  <img
                    src={assetPath(img)}
                    alt={`${product.name} — фото ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {product.video && (
            <div className="rounded-card overflow-hidden border border-sand bg-ink">
              <video
                src={assetPath(product.video)}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[420px] object-contain"
              />
            </div>
          )}
        </div>

        {/* Информация и покупка */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            {isOutOfStock && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-oat text-muted border border-sand">
                Товар закончился
              </span>
            )}

            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight">
              {product.name}
            </h1>

            <p className="text-2xl sm:text-3xl font-semibold text-ink pt-1">
              {formatPrice(currentPrice)}
            </p>
          </div>

          {/* Выбор размера */}
          {product.sizes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted">Размер / вариант</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s, idx) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSelectedSizeIdx(idx)}
                    className={`px-4 py-2 rounded-btn border text-sm transition-colors ${
                      selectedSizeIdx === idx
                        ? 'bg-ink text-milk border-ink font-medium'
                        : 'bg-milk text-ink border-sand hover:bg-oat'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Выбор расцветки */}
          {colors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted">Расцветка</p>
              <div className="flex flex-wrap gap-2">
                {colors.map((color, idx) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    className={`px-4 py-2 rounded-btn border text-sm transition-colors ${
                      selectedColorIdx === idx
                        ? 'bg-ink text-milk border-ink font-medium'
                        : 'bg-milk text-ink border-sand hover:bg-oat'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Кнопки действий */}
          <div className="space-y-3">
            {isOutOfStock ? (
              <button
                type="button"
                onClick={() =>
                  openNotifyModal({
                    productId: product.id,
                    productName: product.name,
                    sizeLabel: variantLabel,
                  })
                }
                className="w-full py-4 px-6 rounded-btn bg-oat hover:bg-sand/70 border border-sand text-ink text-base font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Bell className="w-5 h-5 text-terracotta" />
                <span>Уведомить, когда появится в наличии</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                className="w-full py-4 px-6 rounded-btn bg-terracotta hover:bg-terracotta-dark text-milk text-base font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-5 h-5" />
                <span>Добавить в корзину</span>
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={SITE_CONFIG.telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-4 rounded-btn bg-milk border border-sand hover:bg-oat text-ink text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-terracotta" />
                <span>Спросить в Telegram</span>
              </a>
              <a
                href={SITE_CONFIG.vkMessagesUrl}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-4 rounded-btn bg-milk border border-sand hover:bg-oat text-ink text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-flax" />
                <span>Написать ВКонтакте</span>
              </a>
            </div>
          </div>

          {/* Калькулятор доставки прямо в карточке */}
          <DeliveryCalculator weightKg={product.weightKg} compact />

          {/* Описание из ВК */}
          {product.description && (
            <div className="space-y-2 pt-2">
              <h2 className="font-serif text-2xl font-medium text-ink">Описание</h2>
              <p className="text-sm text-ink/90 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Аккордеон характеристик */}
          <div className="border-t border-sand divide-y divide-sand">
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion('comp')}
                className="w-full py-3.5 flex items-center justify-between text-sm font-medium text-ink"
              >
                <span>Состав и вес</span>
                <span>{openAccordion === 'comp' ? '−' : '+'}</span>
              </button>
              {openAccordion === 'comp' && (
                <p className="pb-3.5 text-sm text-muted">
                  {product.composition}. Расчётный вес с упаковкой: ~{product.weightKg} кг.
                </p>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion('care')}
                className="w-full py-3.5 flex items-center justify-between text-sm font-medium text-ink"
              >
                <span>Уход за изделием</span>
                <span>{openAccordion === 'care' ? '−' : '+'}</span>
              </button>
              {openAccordion === 'care' && (
                <p className="pb-3.5 text-sm text-muted">
                  Деликатная стирка при 30–40 °C без отбеливателей с хлором, отжим до 600–800
                  оборотов, сушка в расправленном виде.{' '}
                  <Link href="/care" className="underline text-terracotta">
                    Подробная памятка по уходу
                  </Link>
                </p>
              )}
            </div>
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion('delivery')}
                className="w-full py-3.5 flex items-center justify-between text-sm font-medium text-ink"
              >
                <span>Доставка и упаковка</span>
                <span>{openAccordion === 'delivery' ? '−' : '+'}</span>
              </button>
              {openAccordion === 'delivery' && (
                <p className="pb-3.5 text-sm text-muted">
                  Отправляем СДЭК, Почтой России и Яндекс Доставкой по всей России. Каждый заказ
                  бережно упакован в нашу фирменную упаковку.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* С ЭТИМ ЧАСТО БЕРУТ */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-sand">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-[0.2em] text-muted mb-1">Дополнить заказ</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              С этим часто берут
            </h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
