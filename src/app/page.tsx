'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MessageCircle, Send, Star, Store } from 'lucide-react';
import { CATEGORIES, SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';
import { getCategoryCounts } from '@/lib/catalog';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/ProductCard';

const CAT_PHRASES = [
  '100% настоящий костромской лён',
  'Мягче с каждой стиркой',
  'Проверено котами на мягкость',
  'Мур! Заходите в каталог',
];

export default function HomePage() {
  const { products, city, setCityModalOpen } = useStore();
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [petCount, setPetCount] = useState(0);
  const [ctaHover, setCtaHover] = useState(false);
  const [blanketBubble, setBlanketBubble] = useState(false);

  const counts = useMemo(() => getCategoryCounts(products), [products]);

  const featuredProducts = useMemo(() => {
    const picked = products.filter((p) => p.featured);
    return (picked.length >= 8 ? picked : products.filter((p) => p.fulfillment === 'instant')).slice(
      0,
      8
    );
  }, [products]);

  const heroCats = CATEGORIES.slice(0, 2);
  const restCats = CATEGORIES.slice(2);

  const handlePetCat = () => {
    setPhraseIdx((i) => (i + 1) % CAT_PHRASES.length);
    setPetCount((c) => c + 1);
  };

  return (
    <div className="bg-milk">
      {/* 1. ОБЛОЖКА (HERO) — чистый белый фон, крупная фотография без рамок и наклеек */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] font-medium text-ink leading-[1.05] tracking-tight">
              Настоящий костромской лён
            </h1>

            <p className="text-base sm:text-lg text-muted leading-relaxed max-w-md">
              Одеяла, подушки и текстиль с честным составом для дома и подарков.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link
                href="/catalog"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-terracotta hover:bg-terracotta-dark text-milk text-sm font-medium transition-colors min-h-[46px]"
              >
                <span>Выбрать в каталоге</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/store"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-oat hover:bg-sand/70 text-ink text-sm font-medium transition-colors min-h-[46px]"
              >
                <Store className="w-4 h-4 text-terracotta" />
                <span>Магазин в Костроме</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-[4/3] sm:aspect-[16/11] rounded-2xl overflow-hidden bg-oat">
              <img
                src={assetPath('/store/bed-display.webp')}
                alt="Натуральное льняное постельное бельё и одеяла Дом да Лён"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. ВЫГОДЫ — открытая строка на мягком светлом фоне без коробок */}
      <section className="bg-oat border-y border-sand/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-sand">
            <div className="lg:pr-8">
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Честный лён</h2>
              <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                Натуральное волокно без синтетических имитаций.
              </p>
            </div>
            <div className="lg:px-8">
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Прямые цены</h2>
              <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                Заказ напрямую у семейного бренда.
              </p>
            </div>
            <div className="lg:px-8">
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Выбор доставки</h2>
              <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                СДЭК, Почта России и Яндекс Доставка в г. {city}.
              </p>
            </div>
            <div className="lg:pl-8">
              <h2 className="font-serif text-lg sm:text-xl font-medium text-ink">Своя упаковка</h2>
              <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
                Аккуратно собираем — сразу готово к подарку.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. КАТАЛОГ — асимметричная bento-сетка */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex items-baseline justify-between gap-4 mb-8">
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">Каталог</h2>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
          >
            <span>Все {products.length} товаров</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 2 главных направления крупно */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          {heroCats.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?cat=${cat.slug}`}
              className="group relative aspect-[16/10] rounded-2xl overflow-hidden bg-oat block"
            >
              <img
                src={assetPath(cat.image)}
                alt={cat.label}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex items-end justify-between gap-4 text-milk">
                <div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-medium">{cat.label}</h3>
                  <p className="text-xs sm:text-sm text-milk/85 mt-1 max-w-sm line-clamp-1">
                    {cat.shortDesc}
                  </p>
                </div>
                <span className="text-xs text-milk/90 shrink-0">{counts[cat.slug] || 0} мод.</span>
              </div>
            </Link>
          ))}
        </div>

        {/* Остальные 6 категорий без рамок */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {restCats.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?cat=${cat.slug}`}
              className="group block"
            >
              <div className="aspect-square rounded-2xl overflow-hidden bg-oat mb-2.5">
                <img
                  src={assetPath(cat.image)}
                  alt={cat.label}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-serif text-base sm:text-lg font-medium text-ink group-hover:text-terracotta transition-colors leading-snug">
                  {cat.label}
                </h3>
                <span className="text-xs text-muted shrink-0">{counts[cat.slug] || 0}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. В НАЛИЧИИ СЕЙЧАС */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-sand/80">
        <div className="flex items-baseline justify-between gap-4 mb-8">
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
            В наличии сейчас
          </h2>
          <Link
            href="/catalog?mode=instant"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline"
          >
            <span>Быстрый заказ</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 5. ПОЧЕМУ «ДОМ ДА ЛЁН» — редакционный блок с интерактивным котом */}
      <section className="bg-oat border-y border-sand/70 py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-milk">
                <img
                  src={assetPath('/store/bed-lace.webp')}
                  alt="Фактура натурального костромского льна"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
                Почему «Дом да Лён»
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-4 border-y border-sand">
                <div>
                  <p className="font-medium text-sm text-ink">Свои коллекции</p>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    Одеяла, подушки и бельё отшиваются специально для нас.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-sm text-ink">Ручной отбор</p>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    Проверяем плотность ткани и швы для зала магазина.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-sm text-ink">Живая лавка</p>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    Открыты каждый день в центре Костромы.
                  </p>
                </div>
              </div>

              {/* Интерактивный кот: при клике («погладить») отвечает тёплыми фразами */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <button
                  type="button"
                  onClick={handlePetCat}
                  title="Нажмите, чтобы погладить кота"
                  className="group relative flex items-center gap-4 text-left focus:outline-none"
                >
                  <img
                    key={petCount}
                    src={assetPath('/cat-linen.webp')}
                    alt="Рыжий кот Дом да Лён спит на стопке льняного белья"
                    className={`w-28 sm:w-32 h-auto shrink-0 transition-transform duration-300 group-hover:scale-105 ${
                      petCount > 0 ? 'animate-cat-hop' : ''
                    }`}
                  />
                  <div className="space-y-1.5">
                    <span className="inline-block px-3.5 py-2 rounded-2xl rounded-bl-sm bg-milk border border-sand text-xs sm:text-sm text-ink shadow-sm">
                      {CAT_PHRASES[phraseIdx]}
                    </span>
                    <span className="block text-[11px] text-muted">
                      Нажмите на кота, чтобы погладить
                    </span>
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/about"
                  className="px-5 py-2.5 rounded-xl bg-ink text-milk text-sm font-medium hover:bg-ink/90 transition-colors"
                >
                  О бренде
                </Link>
                <Link
                  href="/care"
                  className="px-5 py-2.5 rounded-xl bg-milk border border-sand text-ink text-sm font-medium hover:bg-milk/70 transition-colors"
                >
                  Уход за льном
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ЛАВКА В КОСТРОМЕ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
              Лавка в Костроме
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Приходите потрогать ткань вживую, сравнить оттенки, выбрать скатерть, полотенца или
              привезти домой костромской мёд и травяной чай.
            </p>
            <div className="pt-2 border-t border-sand space-y-1 text-sm">
              <p className="font-medium text-ink">{SITE_CONFIG.address}</p>
              <p className="text-muted">{SITE_CONFIG.hours}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/store"
                className="px-5 py-2.5 rounded-xl bg-terracotta text-milk text-sm font-medium hover:bg-terracotta-dark transition-colors"
              >
                Маршрут и фото
              </Link>
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-oat text-ink text-sm font-medium hover:bg-sand/70 transition-colors"
              >
                Доставка в г. {city}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-oat">
              <img
                src={assetPath('/store/aisle.webp')}
                alt="Зал магазина Дом да Лён в Костроме"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-oat">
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

      {/* 7. ОТЗЫВЫ — чистая редакционная полоса */}
      <section className="bg-oat border-y border-sand/70 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-baseline justify-between gap-4 mb-10">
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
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
                className="flex flex-col justify-between gap-4 pt-4 border-t border-sand"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-terracotta">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-terracotta" />
                    ))}
                  </div>
                  <p className="text-sm text-ink leading-relaxed">«{rev.text}»</p>
                </div>
                <p className="text-xs text-muted">
                  <span className="font-medium text-ink">{rev.author}</span> · {rev.source}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. ФИНАЛЬНЫЙ CTA — открытый, с интерактивным котом под одеялом */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-4 text-center space-y-4">
        <div className="relative inline-flex flex-col items-center">
          {blanketBubble && (
            <span className="mb-2 px-3.5 py-1.5 rounded-full bg-oat border border-sand text-xs text-ink animate-toast-in">
              Мур! Напишите нам — подскажем за пару минут
            </span>
          )}
          <button
            type="button"
            onClick={() => setBlanketBubble((b) => !b)}
            title="Нажмите на кота"
            className="focus:outline-none"
          >
            <img
              src={assetPath('/cats/cat-blanket.webp')}
              alt="Кот под льняным одеялом"
              loading="lazy"
              className={`w-28 sm:w-32 h-auto mx-auto transition-transform duration-300 hover:scale-105 ${
                ctaHover ? 'animate-cat-wiggle' : ''
              }`}
            />
          </button>
        </div>

        <h2 className="font-serif text-3xl sm:text-4xl font-medium text-ink">
          Поможем выбрать размер
        </h2>
        <p className="text-sm sm:text-base text-muted max-w-md mx-auto">
          Подскажем по плотности ткани, расцветкам в зале и доставке в ваш город.
        </p>

        <div
          className="flex flex-col sm:flex-row justify-center gap-3 pt-2"
          onMouseEnter={() => setCtaHover(true)}
          onMouseLeave={() => setCtaHover(false)}
        >
          <a
            href={SITE_CONFIG.telegramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-ink text-milk text-sm font-medium hover:bg-ink/90 transition-colors min-h-[46px]"
          >
            <Send className="w-4 h-4" />
            <span>Написать в Telegram</span>
          </a>
          <a
            href={SITE_CONFIG.vkMessagesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-oat text-ink text-sm font-medium hover:bg-sand/70 transition-colors min-h-[46px]"
          >
            <MessageCircle className="w-4 h-4 text-flax" />
            <span>Написать ВКонтакте</span>
          </a>
        </div>
      </section>
    </div>
  );
}
