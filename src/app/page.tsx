'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Package,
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
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-oat/50 border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-milk border border-sand text-xs text-muted">
                <MapPin className="w-3.5 h-3.5 text-terracotta" />
                <span>Кострома · Красные Ряды, 1 · натуральный лён</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium text-ink leading-[1.06]">
                Тёплый дом начинается с настоящего костромского льна
              </h1>

              <p className="text-base sm:text-lg text-muted leading-relaxed max-w-xl">
                «Дом да Лён» — семейный бренд домашнего текстиля. Собственные коллекции одеял,
                подушек и постельного белья, отшитые в Костроме по нашим стандартам, и лавка
                уютного льна для всего дома.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-btn bg-terracotta hover:bg-terracotta-dark text-milk text-sm font-medium transition-colors"
                >
                  <span>Перейти в каталог</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/store"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-btn bg-milk hover:bg-oat border border-sand text-ink text-sm font-medium transition-colors"
                >
                  <Store className="w-4 h-4 text-terracotta" />
                  <span>Магазин в Костроме</span>
                </Link>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sage" />
                  Без синтетических имитаций под видом льна
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-sage" />
                  На сайте дешевле, чем на маркетплейсах
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] sm:aspect-[5/4] rounded-card overflow-hidden border border-sand bg-oat">
                <img
                  src={assetPath('/store/bed-display.webp')}
                  alt="Натуральное льняное постельное бельё и одеяла Дом да Лён"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-xs p-4 rounded-btn bg-milk/92 backdrop-blur-sm border border-sand flex items-center gap-3">
                  <img
                    src={assetPath('/logo.png')}
                    alt="Кот Дом да Лён"
                    className="w-11 h-11 rounded-lg object-contain shrink-0 bg-linen p-1"
                  />
                  <div className="text-xs">
                    <p className="font-medium text-ink">Фирменная упаковка в каждом заказе</p>
                    <p className="text-muted mt-0.5">
                      Расчёт доставки в г. {city} прямо в корзине
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ПОЛОСА ПРЕИМУЩЕСТВ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 border-b border-sand/80">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-4 rounded-card bg-milk border border-sand/80 space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-xl font-medium text-ink">Настоящий лён</h2>
            <p className="text-xs text-muted leading-relaxed">
              Честный состав без удешевляющих подмен. Ткань дышит и служит годами.
            </p>
          </div>
          <div className="p-4 rounded-card bg-milk border border-sand/80 space-y-1.5">
            <Sparkles className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-xl font-medium text-ink">Цены ниже площадок</h2>
            <p className="text-xs text-muted leading-relaxed">
              Напрямую на сайте без комиссий маркетплейсов и переплат.
            </p>
          </div>
          <div className="p-4 rounded-card bg-milk border border-sand/80 space-y-1.5">
            <Package className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-xl font-medium text-ink">Своя упаковка</h2>
            <p className="text-xs text-muted leading-relaxed">
              Аккуратно складываем и упаковываем каждый заказ — удобно брать в подарок.
            </p>
          </div>
          <div className="p-4 rounded-card bg-milk border border-sand/80 space-y-1.5">
            <Truck className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-xl font-medium text-ink">Выбор доставки</h2>
            <p className="text-xs text-muted leading-relaxed">
              СДЭК, Почта России, Яндекс Доставка по РФ, в Беларусь и Казахстан.
            </p>
          </div>
        </div>
      </section>

      {/* 3. КАТЕГОРИИ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted mb-1.5">Ассортимент</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              Разделы каталога
            </h2>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
          >
            <span>Смотреть все {products.length} товаров</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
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
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-2xl font-medium text-ink group-hover:text-terracotta transition-colors">
                      {cat.label}
                    </h3>
                    <span className="text-xs text-muted">{counts[cat.slug] || 0}</span>
                  </div>
                  <p className="text-xs text-muted mt-1 leading-relaxed">{cat.shortDesc}</p>
                </div>
                <span className="text-[11px] text-sage font-medium">{cat.fulfillmentNote}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. ПОПУЛЯРНЫЕ ТОВАРЫ (ОПЛАТА СРАЗУ) */}
      <section className="bg-oat/45 border-y border-sand py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted mb-1.5">
                В наличии с мгновенным оформлением
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
                Одеяла, подушки и постельное бельё
              </h2>
            </div>
            <Link
              href="/catalog?mode=instant"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
            >
              <span>Все позиции в наличии</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. О БРЕНДЕ И ФИЛОСОФИЯ С КОТОМ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-card bg-milk border border-sand p-6 sm:p-10">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-btn overflow-hidden bg-oat">
              <img
                src={assetPath('/store/bed-lace.webp')}
                alt="Фактура натурального костромского льна"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">О бренде «Дом да Лён»</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink leading-tight">
              Семейное дело из Костромы, где любят настоящий лён и котиков
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Мы сами разрабатываем и заказываем пошив наших одеял, подушек и комплектов
              постельного белья, а для зала магазина в Костроме вручную отбираем лучшие изделия
              у проверенных костромских мастеров. Для нас важно, чтобы за словом «лён» стояла
              настоящая льняная нить, а не синтетика под его видом.
            </p>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Наш символ — рыжий кот с цветком льна. Коты в нашей семье — тихая философия уюта:
              они первыми проверяют мягкость пледа и безошибочно выбирают натуральные ткани.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/about"
                className="px-5 py-2.5 rounded-btn bg-ink text-milk text-sm font-medium hover:bg-ink/90 transition-colors"
              >
                Подробнее о нас
              </Link>
              <Link
                href="/care"
                className="px-5 py-2.5 rounded-btn bg-linen border border-sand text-ink text-sm font-medium hover:bg-oat transition-colors"
              >
                Как ухаживать за льном
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ОФЛАЙН-МАГАЗИН В КОСТРОМЕ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Офлайн-лавка</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              Магазин «Дом да Лён» на Красных Рядах
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Если вы в Костроме или приехали в гости — заходите потрогать ткань вживую,
              выбрать скатерть, полотенца, одежду или привезти домой костромской мёд и травяной чай.
            </p>
            <div className="p-4 rounded-btn bg-milk border border-sand space-y-1 text-sm">
              <p className="font-medium text-ink">{SITE_CONFIG.address}</p>
              <p className="text-muted">{SITE_CONFIG.hours}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/store"
                className="px-5 py-2.5 rounded-btn bg-terracotta text-milk text-sm font-medium hover:bg-terracotta-dark transition-colors"
              >
                Фото и маршрут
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

          <div className="lg:col-span-7 grid grid-cols-2 gap-4">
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
      <section className="bg-oat/45 border-t border-sand py-12 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted mb-1.5">Доверие</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
                Отзывы покупателей
              </h2>
            </div>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
            >
              <span>Все отзывы и оценки</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                author: 'Елена М., Москва',
                source: 'Wildberries',
                text: 'Брала одеяло «Подснежник» и подушки. Под ним совершенно не жарко, ткань плотная и очень приятная к телу. Отдельное спасибо за аккуратную упаковку.',
              },
              {
                author: 'Ольга С., Ярославль',
                source: 'Яндекс Карты',
                text: 'Заезжали в магазин на Красных Рядах по пути. Огромный выбор настоящего льна, хозяйка помогла подобрать скатерть и полотенца в подарок.',
              },
              {
                author: 'Наталья К., Екатеринбург',
                source: 'Ozon',
                text: 'Заказываю уже второй комплект постельного белья. После стирки лён становится ещё мягче, швы ровные, нитки не торчат.',
              },
            ].map((rev) => (
              <div
                key={rev.author}
                className="p-5 rounded-card bg-milk border border-sand space-y-3"
              >
                <div className="flex items-center gap-1 text-terracotta">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-terracotta" />
                  ))}
                </div>
                <p className="text-sm text-ink leading-relaxed">«{rev.text}»</p>
                <div className="text-xs text-muted pt-1">
                  <span className="font-medium text-ink">{rev.author}</span> · {rev.source}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
