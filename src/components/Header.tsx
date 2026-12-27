'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MapPin, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';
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
  const { city, cartCount, setCartOpen, setCityModalOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Верхняя строка со статусом магазина и городом */}
      <div className="bg-ink text-milk/90 text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCityModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-milk hover:text-sand transition-colors underline decoration-milk/40 underline-offset-4"
            >
              <MapPin className="w-3.5 h-3.5 text-terracotta" />
              <span>Ваш город: {city}</span>
            </button>
            <span className="hidden sm:inline text-milk/40">·</span>
            <span className="hidden sm:inline text-milk/75">
              Доставка по РФ, Беларуси и Казахстану
            </span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-milk/80">
            <span>{SITE_CONFIG.address}</span>
            <span className="text-milk/40">·</span>
            <span>{SITE_CONFIG.hours}</span>
          </div>
        </div>
      </div>

      {/* Основная шапка */}
      <header className="sticky top-0 z-40 bg-milk/95 backdrop-blur-md border-b border-sand">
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

            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-10 h-10 rounded-xl bg-linen border border-sand flex items-center justify-center overflow-hidden">
                <img
                  src={assetPath('/logo.png')}
                  alt="Дом да Лён"
                  className="w-9 h-9 object-contain"
                />
              </div>
              <div className="leading-tight">
                <span className="font-serif text-xl sm:text-2xl font-semibold text-ink tracking-tight block">
                  {SITE_CONFIG.brandName}
                </span>
                <span className="text-[11px] text-muted tracking-wider uppercase hidden sm:block">
                  Кострома · натуральный лён
                </span>
              </div>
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
              className="relative flex items-center gap-2 py-2 px-3 sm:px-4 rounded-btn bg-linen hover:bg-oat border border-sand text-ink transition-colors"
            >
              <ShoppingBag className="w-5 h-5 text-terracotta" />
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
