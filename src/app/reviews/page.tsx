import React from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';
import { REAL_REVIEWS, YANDEX_STATS } from '@/data/reviews';

export default function ReviewsPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={assetPath('/cats/cat-pillow.webp')}
            alt="Кот спит на льняной подушке"
            className="w-24 sm:w-28 h-auto shrink-0"
          />
          <div className="space-y-1.5">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">
              Рейтинг {YANDEX_STATS.rating} из 5 · {YANDEX_STATS.reviewsCount} отзывов на Яндекс Картах
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">
              Отзывы о «Дом да Лён»
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5 text-xs">
          <a
            href={SITE_CONFIG.yandexMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-milk border border-sand hover:bg-oat"
          >
            <span>Яндекс Карты</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={SITE_CONFIG.wildberriesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-milk border border-sand hover:bg-oat"
          >
            <span>Wildberries</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={SITE_CONFIG.ozonUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-btn bg-milk border border-sand hover:bg-oat"
          >
            <span>Ozon</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {REAL_REVIEWS.map((r) => (
            <div
              key={r.id}
              className="p-6 rounded-card bg-milk border border-sand space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-terracotta">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-terracotta" />
                  ))}
                </div>
                <p className="text-xs font-medium text-terracotta">{r.topic}</p>
                <p className="text-sm text-ink/90 leading-relaxed">«{r.text}»</p>
              </div>
              <div className="pt-3 border-t border-sand/60 text-xs text-muted">
                <strong className="text-ink">{r.author}</strong> · {r.date} · {r.source}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 rounded-card bg-milk border border-sand overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand bg-oat/70 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-ink">Живая лента Яндекс Карт</span>
            <a
              href={SITE_CONFIG.yandexMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-terracotta hover:underline"
            >
              <span>Оставить отзыв</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <iframe
            src={YANDEX_STATS.widgetUrl}
            title="Отзывы о Дом да Лён на Яндекс Картах"
            className="w-full h-[560px] border-0 bg-milk"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
