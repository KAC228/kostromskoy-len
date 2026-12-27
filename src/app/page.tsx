'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Package,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { CATEGORIES, SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';
import { getCategoryCounts } from '@/lib/catalog';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function HomePage() {
  const { products, city, setCityModalOpen } = useStore();

  const counts = useMemo(() => getCategoryCounts(products), [products]);

  const featuredProducts = useMemo(() => {
    const picked = products.filter((p) => p.featured);
    return (picked.length >= 8 ? picked : products.filter((p) => p.fulfillment === 'instant')).slice(
      0,
      8
    );
  }, [products]);

  return (
    <div>
      {/* 1. ОБЛОЖКА (HERO) */}
      <section className="bg-oat/50 border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-milk border border-sand text-xs text-muted">
                <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
                <span>Кострома · Красные Ряды, 1</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-medium text-ink leading-[1.08]">
                Настоящий костромской лён
              </h1>

              <p className="text-base sm:text-lg text-muted leading-relaxed max-w-lg">
                Одеяла, подушки и текстиль с честным составом для дома и подарков.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/catalog"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-btn bg-terracotta hover:bg-terracotta-dark text-milk text-sm font-medium transition-colors min-h-[44px]"
                >
                  <span>Выбрать в каталоге</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/store"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-btn bg-milk hover:bg-oat border border-sand text-ink text-sm font-medium transition-colors min-h-[44px]"
                >
                  <Store className="w-4 h-4 text-terracotta" />
                  <span>Магазин в Костроме</span>
                </Link>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
                  Без синтетических имитаций
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
                  Своя упаковка
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sage shrink-0" />
                  Доставка по всей России
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="relative aspect-[4/3] sm:aspect-[5/4] rounded-card overflow-hidden border border-sand bg-oat">
                <img
                  src={assetPath('/store/bed-display.webp')}
                  alt="Натуральное льняное постельное бельё и одеяла Дом да Лён"
                  className="w-full h-full object-cover"
                />
                <div className="hidden sm:flex absolute bottom-5 left-5 max-w-xs p-3.5 rounded-btn bg-milk/95 backdrop-blur-sm border border-sand items-center gap-3">
                  <img
                    src={assetPath('/logo.png')}
                    alt="Кот Дом да Лён"
                    className="w-10 h-10 rounded-lg object-contain shrink-0 bg-linen p-1"
                  />
                  <div className="text-xs">
                    <p className="font-medium text-ink">Фирменная упаковка</p>
                    <p className="text-muted mt-0.5">Расчёт доставки в г. {city} в корзине</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ВЫГОДЫ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 border-b border-sand/80">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          <div className="p-4 sm:p-5 rounded-card bg-milk border border-sand/80 flex flex-col justify-between gap-2">
            <ShieldCheck className="w-5 h-5 text-terracotta" />
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Честный лён</h2>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Натуральное волокно без удешевляющих подмен.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-card bg-milk border border-sand/80 flex flex-col justify-between gap-2">
            <Sparkles className="w-5 h-5 text-terracotta" />
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Прямые цены</h2>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Заказ напрямую у семейного бренда без посредников.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-card bg-milk border border-sand/80 flex flex-col justify-between gap-2">
            <Truck className="w-5 h-5 text-terracotta" />
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Выбор доставки</h2>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                СДЭК, Почта России и Яндекс Доставка до вашего города.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-card bg-milk border border-sand/80 flex flex-col justify-between gap-2">
            <Package className="w-5 h-5 text-terracotta" />
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Своя упаковка</h2>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                Аккуратно собираем заказ — сразу можно дарить.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. РАЗДЕЛЫ КАТАЛОГА */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">Каталог</h2>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
          >
            <span>Все {products.length} товаров</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?cat=${cat.slug}`}
              className="group rounded-card bg-milk border border-sand overflow-hidden hover:border-terracotta/60 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-oat">
                <img
                  src={assetPath(cat.image)}
                  alt={cat.label}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                />
              </div>
              <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-lg sm:text-2xl font-medium text-ink group-hover:text-terracotta transition-colors">
                      {cat.label}
                    </h3>
                    <span className="text-xs text-muted shrink-0">{counts[cat.slug] || 0}</span>
                  </div>
                  <p className="hidden sm:block text-xs text-muted mt-1 leading-relaxed line-clamp-2">
                    {cat.shortDesc}
                  </p>
                </div>
                <span className="text-[11px] text-sage font-medium">{cat.fulfillmentNote}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. ХИТЫ В НАЛИЧИИ */}
      <section className="bg-oat/45 border-y border-sand py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              В наличии сейчас
            </h2>
            <Link
              href="/catalog?mode=instant"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
            >
              <span>Все позиции для быстрого заказа</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. ДОКАЗАТЕЛЬСТВА */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-card bg-milk border border-sand p-5 sm:p-10">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-btn overflow-hidden bg-oat">
              <img
                src={assetPath('/store/bed-lace.webp')}
                alt="Фактура натурального костромского льна"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight">
              Почему «Дом да Лён»
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-btn bg-linen border border-sand/70">
                <p className="font-medium text-sm text-ink">Свои коллекции</p>
                <p className="text-xs text-muted mt-1">
                  Одеяла, подушки и бельё отшиваются специально для нас.
                </p>
              </div>
              <div className="p-3.5 rounded-btn bg-linen border border-sand/70">
                <p className="font-medium text-sm text-ink">Ручной отбор</p>
                <p className="text-xs text-muted mt-1">
                  Проверяем плотность ткани и швы для зала магазина.
                </p>
              </div>
              <div className="p-3.5 rounded-btn bg-linen border border-sand/70">
                <p className="font-medium text-sm text-ink">Живая лавка</p>
                <p className="text-xs text-muted mt-1">
                  Открыты ежедневно в центре Костромы на Красных Рядах, 1.
                </p>
              </div>
            </div>

            <p className="text-sm text-muted leading-relaxed">
              Рыжий кот на нашем логотипе — не случайность: коты в нашей семье первыми проверяют
              мягкость льна и безошибочно выбирают натуральные ткани.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <img
                src={assetPath('/cat-linen.webp')}
                alt="Рыжий кот Дом да Лён спит на стопке льняного белья"
                className="w-24 sm:w-28 h-auto shrink-0"
              />
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/about"
                  className="px-5 py-2.5 rounded-btn bg-ink text-milk text-sm font-medium hover:bg-ink/90 transition-colors"
                >
                  О бренде
                </Link>
                <Link
                  href="/care"
                  className="px-5 py-2.5 rounded-btn bg-linen border border-sand text-ink text-sm font-medium hover:bg-oat transition-colors"
                >
                  Уход за льном
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ОФЛАЙН-МАГАЗИН */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              Лавка в Костроме
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Приходите потрогать ткань вживую, сравнить оттенки, выбрать скатерть, полотенца,
              одежду или привезти домой костромской мёд и чай.
            </p>
            <div className="p-4 rounded-btn bg-milk border border-sand flex items-center justify-between gap-4">
              <div className="space-y-1 text-sm">
                <p className="font-medium text-ink">{SITE_CONFIG.address}</p>
                <p className="text-muted">{SITE_CONFIG.hours}</p>
              </div>
              <img
                src={assetPath('/cats/cat-tea.webp')}
                alt="Кот за столом с чаем и мёдом"
                loading="lazy"
                className="w-20 h-auto shrink-0"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/store"
                className="px-5 py-2.5 rounded-btn bg-terracotta text-milk text-sm font-medium hover:bg-terracotta-dark transition-colors"
              >
                Маршрут и фото
              </Link>
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="px-5 py-2.5 rounded-btn bg-milk border border-sand text-ink text-sm font-medium hover:bg-oat transition-colors"
              >
                Доставка в г. {city}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="aspect-[4/3] rounded-card overflow-hidden border border-sand bg-oat">
              <img
                src={assetPath('/store/aisle.webp')}
                alt="Зал магазина Дом да Лён в Костроме"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-card overflow-hidden border border-sand bg-oat">
              <img
                src={assetPath('/store/sign.webp')}
                alt="Вывеска магазина Дом да Лён на Красных Рядах"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 7. ОТЗЫВЫ */}
      <section className="bg-oat/45 border-y border-sand py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              Оценки покупателей
            </h2>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
            >
              <span>Все отзывы</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                author: 'Елена М., Москва',
                source: 'Wildberries',
                text: 'Брала одеяло «Подснежник» и подушки. Под ним не жарко, ткань плотная и очень приятная к телу. Спасибо за аккуратную упаковку.',
              },
              {
                author: 'Ольга С., Ярославль',
                source: 'Яндекс Карты',
                text: 'Заезжали в магазин на Красных Рядах по пути. Огромный выбор настоящего льна, помогли подобрать скатерть и полотенца в подарок.',
              },
              {
                author: 'Наталья К., Екатеринбург',
                source: 'Ozon',
                text: 'Заказываю уже второй комплект постельного белья. После стирки лён становится ещё мягче, швы ровные, нитки не торчат.',
              },
            ].map((rev) => (
              <div
                key={rev.author}
                className="p-5 rounded-card bg-milk border border-sand flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-terracotta">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-terracotta" />
                    ))}
                  </div>
                  <p className="text-sm text-ink leading-relaxed">«{rev.text}»</p>
                </div>
                <div className="text-xs text-muted pt-2 border-t border-sand/60">
                  <span className="font-medium text-ink">{rev.author}</span> · {rev.source}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. ФИНАЛЬНЫЙ CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16">
        <div className="rounded-card bg-milk border border-sand p-6 sm:p-10 text-center space-y-4">
          <img
            src={assetPath('/cats/cat-blanket.webp')}
            alt="Кот под льняным одеялом"
            loading="lazy"
            className="w-28 sm:w-32 h-auto mx-auto"
          />
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
            Поможем выбрать размер
          </h2>
          <p className="text-sm sm:text-base text-muted max-w-lg mx-auto">
            Напишите нам — подскажем по плотности ткани, расцветкам в зале и доставке в ваш город.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <a
              href={SITE_CONFIG.telegramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-btn bg-ink text-milk text-sm font-medium hover:bg-ink/90 transition-colors min-h-[44px]"
            >
              <Send className="w-4 h-4" />
              <span>Написать в Telegram</span>
            </a>
            <a
              href={SITE_CONFIG.vkMessagesUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-btn bg-linen border border-sand text-ink text-sm font-medium hover:bg-oat transition-colors min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4 text-flax" />
              <span>Написать ВКонтакте</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
