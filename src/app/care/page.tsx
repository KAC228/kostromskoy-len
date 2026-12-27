'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { assetPath } from '@/lib/paths';

const FAQS = [
  {
    q: 'Сильно ли садится натуральный лён после первой стирки?',
    a: 'Умягчённый (стиранный на производстве) лён практически не даёт усадки. Классический плотный лён при первой стирке при 30–40 °C может дать естественную усадку до 3–5%, поэтому мы закладываем запас по размерам.',
  },
  {
    q: 'Правда ли, что льняное бельё жёсткое?',
    a: 'Новое изделие из плотного льна держит форму, но уже после 1–2 стирок становится заметно мягче, пластичнее и приятнее к коже. Это природное свойство льняного волокна.',
  },
  {
    q: 'Как отличить настоящий лён от синтетической имитации?',
    a: 'Натуральный лён имеет лёгкую неоднородность нити («узелки»), прохладный на ощупь в жару, не электризуется и впитывает влагу, а не скатывает её каплями по поверхности.',
  },
  {
    q: 'Почему одеяла и подушки можно оплатить сразу, а скатерти или полотенца — после подтверждения?',
    a: 'Одеяла, подушки и основные комплекты белья мы держим на точном учёте. Ассортимент зала магазина обновляется постоянно, поэтому перед оплатой продавец за пару минут проверяет наличие нужной расцветки на полке и присылает ссылку на оплату.',
  },
  {
    q: 'Изменится ли стоимость доставки после оформления заказа?',
    a: 'Нет. Цена доставки рассчитывается по весу и тарифной зоне выбранной службы (СДЭК, Почта России, Яндекс Доставка) сразу при оформлении заказа и фиксируется.',
  },
];

export default function CarePage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Памятка покупателю</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">
            Уход за льном и ответы на вопросы
          </h1>
          <p className="text-base text-muted">
            При бережном уходе изделия из костромского льна служат 10–15 лет и с каждой стиркой
            становятся мягче.
          </p>
        </div>
        <img
          src={assetPath('/cats/cat-care.webp')}
          alt="Кот рядом со свежевыстиранным льном"
          className="w-32 sm:w-36 h-auto shrink-0"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          {
            title: 'Стирка при 30–40 °C',
            text: 'Используйте деликатный режим и жидкие средства без хлора и оптических отбеливателей.',
          },
          {
            title: 'Щадящий отжим 600–800 об.',
            text: 'Так волокна не переламываются, а на ткани образуется меньше глубоких заломов.',
          },
          {
            title: 'Естественная сушка',
            text: 'Расправьте ткань сразу после стирки и сушите вдали от прямых батарей. Машинная сушка нежелательна.',
          },
          {
            title: 'Глажка с паром',
            text: 'Гладьте слегка влажный лён с изнанки или используйте отпариватель — либо оставьте лёгкую природную помятость.',
          },
        ].map((tip) => (
          <div key={tip.title} className="p-5 rounded-card bg-milk border border-sand space-y-1.5">
            <h2 className="font-serif text-2xl font-medium text-ink">{tip.title}</h2>
            <p className="text-sm text-muted leading-relaxed">{tip.text}</p>
          </div>
        ))}
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-3xl font-medium text-ink">Частые вопросы</h2>
        <div className="rounded-card bg-milk border border-sand divide-y divide-sand">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="p-5">
              <button
                type="button"
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full text-left flex items-center justify-between gap-4 font-medium text-ink"
              >
                <span>{item.q}</span>
                <span className="text-xl text-terracotta shrink-0">
                  {openIdx === idx ? '−' : '+'}
                </span>
              </button>
              {openIdx === idx && (
                <p className="mt-3 text-sm text-muted leading-relaxed">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="pt-2">
        <Link href="/catalog" className="px-6 py-3 rounded-btn bg-terracotta text-milk text-sm font-medium inline-block">
          Выбрать текстиль в каталоге
        </Link>
      </div>
    </div>
  );
}
