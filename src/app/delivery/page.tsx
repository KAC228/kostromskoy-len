'use client';

import React from 'react';
import { DeliveryCalculator } from '@/components/DeliveryCalculator';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

export default function DeliveryPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Условия заказа</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">
            Доставка, оплата и возврат
          </h1>
          <p className="text-base text-muted max-w-2xl">
            Вы сами выбираете удобную транспортную компанию. Стоимость доставки рассчитывается по
            вашему городу и весу заказа сразу при оформлении и не меняется после оплаты.
          </p>
        </div>
        <img
          src={assetPath('/cats/cat-box.webp')}
          alt="Кот в посылке со льном"
          className="w-32 sm:w-36 h-auto shrink-0"
        />
      </div>

      <DeliveryCalculator weightKg={2.4} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-card bg-milk border border-sand space-y-2">
          <h2 className="font-serif text-2xl font-medium text-ink">Доставка</h2>
          <p className="text-sm text-muted leading-relaxed">
            Отправляем заказы СДЭК (до ПВЗ или курьером), Почтой России и Яндекс Доставкой по
            всей России. Самовывоз в Костроме ({SITE_CONFIG.address}) — бесплатно.
          </p>
        </div>

        <div className="p-5 rounded-card bg-milk border border-sand space-y-2">
          <h2 className="font-serif text-2xl font-medium text-ink">Оплата</h2>
          <p className="text-sm text-muted leading-relaxed">
            Оплата банковской картой или через СБП. Для одеял, подушек и основного постельного
            белья — сразу при оформлении; для товаров из зала магазина — по ссылке после
            быстрой проверки наличия.
          </p>
        </div>

        <div className="p-5 rounded-card bg-milk border border-sand space-y-2">
          <h2 className="font-serif text-2xl font-medium text-ink">Возврат и обмен</h2>
          <p className="text-sm text-muted leading-relaxed">
            Изделие надлежащего качества можно вернуть или обменять в течение 7 дней после
            получения (при сохранении товарного вида, бирок и упаковки). По вопросам возврата
            пишите на {SITE_CONFIG.email} или в Telegram {SITE_CONFIG.telegramHandle}.
          </p>
        </div>
      </div>
    </div>
  );
}
