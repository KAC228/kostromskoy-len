import React from 'react';
import { SITE_CONFIG } from '@/lib/site-config';

export default function OfferPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6 text-sm text-ink/90 leading-relaxed">
      <h1 className="font-serif text-4xl font-medium text-ink">Публичная оферта</h1>
      <p className="text-muted">Редакция для интернет-магазина «{SITE_CONFIG.brandName}»</p>

      <section className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">1. Общие положения</h2>
        <p>
          Продавец — {SITE_CONFIG.legal.owner}, ИНН {SITE_CONFIG.legal.inn}, адрес магазина:{' '}
          {SITE_CONFIG.address}, контактная почта: {SITE_CONFIG.email}. Настоящая оферта
          определяет условия дистанционной продажи текстильных изделий для дома.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">2. Порядок оформления заказа</h2>
        <p>
          Для позиций с точным остатком заказ оформляется с немедленной фиксацией стоимости
          товара и доставки. Для изделий из зала офлайн-магазина заказ передаётся на быструю
          проверку наличия, после чего покупатель получает подтверждение и ссылку на оплату.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">3. Доставка и возврат</h2>
        <p>
          Доставка осуществляется через СДЭК, Почту России, Яндекс Доставку или самовывозом
          из магазина в Костроме. Возврат товара надлежащего качества возможен в течение 7 дней
          с момента получения при сохранении товарного вида и упаковки в соответствии с Законом
          РФ «О защите прав потребителей».
        </p>
      </section>
    </div>
  );
}
