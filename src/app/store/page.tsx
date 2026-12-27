import React from 'react';
import Link from 'next/link';
import { Clock, MapPin, Phone, Send, MessageCircle } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

const STORE_PHOTOS = [
  { src: '/store/sign.webp', alt: 'Вывеска магазина Дом да Лён' },
  { src: '/store/aisle.webp', alt: 'Зал магазина в Костроме' },
  { src: '/store/quilts-shelf.webp', alt: 'Стеллаж с льняными одеялами' },
  { src: '/store/hall-logo.webp', alt: 'Зал и стойка магазина Дом да Лён' },
  { src: '/store/own-production.webp', alt: 'Стеллаж с коллекциями одеял и текстиля' },
  { src: '/store/window-tea.webp', alt: 'Витрина с травяным чаем и мёдом' },
];

export default function StorePage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Офлайн-магазин</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">
            Магазин «Дом да Лён» в Костроме
          </h1>
          <p className="text-base text-muted leading-relaxed">
            У нас в зале можно вживую потрогать плотность ткани, сравнить оттенки небелёного и
            умягчённого льна, выбрать скатерть, плед или полотенца, а также забрать интернет-заказ
            самовывозом без платы за доставку.
          </p>

          <div className="rounded-card bg-milk border border-sand p-5 flex items-center justify-between gap-4">
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-ink">{SITE_CONFIG.address}</p>
                  <p className="text-xs text-muted">Исторический центр Костромы</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                <p className="text-ink">{SITE_CONFIG.hours}</p>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                <a href={SITE_CONFIG.phoneHref} className="text-ink hover:underline">
                  {SITE_CONFIG.phone}
                </a>
              </div>
            </div>
            <img
              src={assetPath('/cats/cat-tea.webp')}
              alt="Кот за столом с чаем и мёдом"
              className="w-24 sm:w-28 h-auto shrink-0"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={SITE_CONFIG.yandexMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 rounded-btn bg-terracotta text-milk text-sm font-medium hover:bg-terracotta-dark transition-colors"
            >
              Построить маршрут в Яндекс Картах
            </a>
            <Link
              href="/catalog"
              className="px-5 py-3 rounded-btn bg-milk border border-sand text-ink text-sm font-medium hover:bg-oat transition-colors"
            >
              Смотреть каталог
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-card overflow-hidden border border-sand bg-milk">
            <iframe
              title="Карта магазина Дом да Лён в Костроме"
              src={`https://yandex.ru/map-widget/v1/?oid=${SITE_CONFIG.yandexOrgId}&ol=biz&z=16`}
              className="w-full h-[360px] sm:h-[420px] border-0"
              loading="lazy"
            />
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted">
            <a href={SITE_CONFIG.telegramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
              <Send className="w-3.5 h-3.5" /> Уточнить наличие в Telegram
            </a>
            <a href={SITE_CONFIG.vkMessagesUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
              <MessageCircle className="w-3.5 h-3.5" /> Написать ВКонтакте
            </a>
          </div>
        </div>
      </div>

      <section className="space-y-5">
        <h2 className="font-serif text-3xl font-medium text-ink">Фотографии магазина</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {STORE_PHOTOS.map((photo) => (
            <div key={photo.src} className="aspect-[4/3] rounded-card overflow-hidden border border-sand bg-oat">
              <img src={assetPath(photo.src)} alt={photo.alt} loading="lazy" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
