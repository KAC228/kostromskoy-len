'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Menu, Search, X } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';
import { BrandLogo } from '@/components/BrandLogo';
import { useStore } from '@/context/StoreContext';

const NAV_LINKS = [
  { href: '/catalog', label: 'Каталог' },
  { href: '/store', label: 'Магазин в Костроме' },
  { href: '/about', label: 'О бренде' },
  { href: '/care', label: 'Уход и FAQ' },
  { href: '/delivery', label: 'Доставка' },
  { href: '/reviews', label: 'Отзывы' },
];

export function Header() {
  const { city, cartCount, setCartOpen, setCityModalOpen, lastAddedItem } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Верхняя строка со статусом магазина и городом */}
      <div className="bg-oat border-b border-sand/80 text-muted text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCityModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-ink hover:text-terracotta transition-colors underline decoration-sand underline-offset-4"
            >
              <MapPin className="w-3.5 h-3.5 text-terracotta" />
              <span>Ваш город: {city}</span>
            </button>
            <span className="hidden sm:inline text-sand">·</span>
            <span className="hidden sm:inline">Доставка по всей России</span>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <span>{SITE_CONFIG.address}</span>
            <span className="text-sand">·</span>
            <span>{SITE_CONFIG.hours}</span>
          </div>
        </div>
      </div>

      {/* Основная шапка */}
      <header className="sticky top-0 z-40 bg-milk/95 backdrop-blur-md border-b border-sand/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Открыть меню"
              className="lg:hidden p-2 -ml-2 rounded-btn text-ink hover:bg-oat transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>

            <Link href="/" className="flex items-center shrink-0 py-1">
              <BrandLogo size="header" compact={scrolled} />
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-[15px] font-medium text-ink/85">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-terracotta transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/catalog"
              aria-label="Поиск по каталогу"
              className="p-2.5 rounded-btn text-ink/80 hover:bg-oat transition-colors"
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`group relative flex items-center gap-2 py-2 px-3 sm:px-4 rounded-btn border transition-colors ${
                cartCount > 0
                  ? 'bg-terracotta/10 border-terracotta/40 text-ink hover:bg-terracotta/15'
                  : 'bg-oat/70 hover:bg-oat border-sand text-ink'
              }`}
            >
              {/* Котик, выглядывающий из корзинки — радостно подпрыгивает при добавлении товара */}
              <svg
                key={lastAddedItem?.ts || 0}
                viewBox="0 0 28 28"
                aria-hidden="true"
                className={`w-6 h-6 shrink-0 overflow-visible ${lastAddedItem ? 'animate-cat-hop' : ''}`}
              >
                {/* Ручка корзинки */}
                <path
                  d="M9.5 11.5 C9.5 7.5, 18.5 7.5, 18.5 11.5"
                  fill="none"
                  stroke="#9E532D"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
                {/* Голова котика, выглядывающая из корзинки */}
                <g className="transition-transform duration-300 group-hover:-translate-y-0.5">
                  <path d="M8.5 11 L7.8 6.8 L11.5 9.2 Z" fill="#EC8433" stroke="#27221E" strokeWidth="1.2" strokeLinejoin="round" />
                  <path d="M19.5 11 L20.2 6.8 L16.5 9.2 Z" fill="#EC8433" stroke="#27221E" strokeWidth="1.2" strokeLinejoin="round" />
                  <ellipse cx="14" cy="12" rx="6" ry="4.5" fill="#EC8433" stroke="#27221E" strokeWidth="1.2" />
                  <ellipse cx="14" cy="13.2" rx="3.2" ry="2.2" fill="#FAF1E2" />
                  <path d="M10.8 11.4 Q11.8 10.4 12.7 11.4" fill="none" stroke="#27221E" strokeWidth="1.1" strokeLinecap="round" />
                  <path d="M15.3 11.4 Q16.2 10.4 17.2 11.4" fill="none" stroke="#27221E" strokeWidth="1.1" strokeLinecap="round" />
                  <circle cx="14" cy="12.7" r="0.7" fill="#27221E" />
                </g>
                {/* Передняя стенка корзинки */}
                <path
                  d="M5.5 13 L22.5 13 L20.8 23.5 C20.6 24.5, 19.8 25, 18.8 25 L9.2 25 C8.2 25, 7.4 24.5, 7.2 23.5 Z"
                  fill="#FDFBF7"
                  stroke="#B8653A"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {/* Плетение / улыбка корзинки и лапки на краю */}
                <circle cx="9.8" cy="13.2" r="1.4" fill="#FAF1E2" stroke="#27221E" strokeWidth="1" />
                <circle cx="18.2" cy="13.2" r="1.4" fill="#FAF1E2" stroke="#27221E" strokeWidth="1" />
                <path d="M10 17.5 L18 17.5 M10.5 21 L17.5 21" stroke="#D7BFA8" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline text-sm font-medium">Корзина</span>
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-terracotta text-milk text-xs font-semibold flex items-center justify-center">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Мобильное меню */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] h-full bg-milk border-r border-sand p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="font-serif text-2xl font-semibold text-ink">
                  {SITE_CONFIG.brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-btn text-muted hover:bg-oat"
                  aria-label="Закрыть меню"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCityModalOpen(true);
                }}
                className="w-full mb-5 flex items-center gap-2 px-3.5 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink"
              >
                <MapPin className="w-4 h-4 text-terracotta" />
                <span>Город: {city}</span>
              </button>

              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-btn text-base text-ink hover:bg-linen transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href="/contacts"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-btn text-base text-ink hover:bg-linen transition-colors"
                >
                  Контакты
                </Link>
              </nav>
            </div>

            <div className="pt-4 border-t border-sand space-y-2 text-xs text-muted">
              <p>{SITE_CONFIG.address}</p>
              <p>{SITE_CONFIG.hours}</p>
              <div className="flex gap-2 pt-2">
                <a
                  href={SITE_CONFIG.vkMessagesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-center py-2 rounded-btn bg-ink text-milk font-medium"
                >
                  ВКонтакте
                </a>
                <a
                  href={SITE_CONFIG.telegramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-center py-2 rounded-btn bg-terracotta text-milk font-medium"
                >
                  Telegram
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
