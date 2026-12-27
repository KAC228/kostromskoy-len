import React from 'react';
import { ExternalLink, Star } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

const REVIEWS = [
  {
    name: 'Елена М.',
    city: 'Москва',
    source: 'Wildberries',
    product: 'Одеяло льняное «Подснежник»',
    text: 'Очень комфортное одеяло. Под ним тепло зимой и совсем не душно летом, ткань приятная на ощупь. Пришло аккуратно упакованным.',
  },
  {
    name: 'Ольга С.',
    city: 'Ярославль',
    source: 'Яндекс Карты',
    product: 'Магазин на Красных Рядах',
    text: 'Заходили в магазин во время поездки в Кострому. Настоящий лён, никакой синтетики, вежливые продавцы. Ушли со скатертью и двумя полотенцами.',
  },
  {
    name: 'Наталья К.',
    city: 'Екатеринбург',
    source: 'Ozon',
    product: 'Постельное бельё из льна',
    text: 'После первой стирки стало мягким и уютным. Швы ровные, цвет спокойный природный. Закажу ещё наволочки в комплект.',
  },
  {
    name: 'Светлана В.',
    city: 'Санкт-Петербург',
    source: 'ВКонтакте',
    product: 'Подушка льняная 50×70',
    text: 'Удобная упругая подушка, не проваливается. Отдельно порадовала консультация — быстро подсказали по плотности и отправили СДЭКом.',
  },
  {
    name: 'Ирина Д.',
    city: 'Казань',
    source: 'Ozon',
    product: 'Одеяло «Фиона»',
    text: 'Думала, что будет тонковато, но наполнитель отлично держит тепло. Доехало в Казань быстро и в аккуратной упаковке.',
  },
  {
    name: 'Марина П.',
    city: 'Кострома',
    source: 'Яндекс Карты',
    product: 'Пледы и домашний текстиль',
    text: 'Покупаем подарки родственникам только здесь. Всегда есть что-то новое в зале, а фирменная упаковка сразу выглядит достойно.',
  },
];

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
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Впечатления покупателей</p>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {REVIEWS.map((r) => (
          <div key={r.name + r.product} className="p-6 rounded-card bg-milk border border-sand space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-1 text-terracotta">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-terracotta" />
                ))}
              </div>
              <p className="text-xs font-medium text-terracotta">{r.product}</p>
              <p className="text-sm text-ink/90 leading-relaxed">«{r.text}»</p>
            </div>
            <div className="pt-3 border-t border-sand/60 text-xs text-muted">
              <strong className="text-ink">{r.name}</strong> ({r.city}) · {r.source}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
