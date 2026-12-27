import React from 'react';
import { SITE_CONFIG } from '@/lib/site-config';

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6 text-sm text-ink/90 leading-relaxed">
      <h1 className="font-serif text-4xl font-medium text-ink">
        Политика обработки персональных данных
      </h1>
      <p className="text-muted">В соответствии с Федеральным законом № 152-ФЗ</p>

      <section className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">1. Оператор данных</h2>
        <p>
          Оператором персональных данных является {SITE_CONFIG.legal.owner} (ИНН{' '}
          {SITE_CONFIG.legal.inn}), e-mail для обращений: {SITE_CONFIG.email}.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">2. Какие данные собираются</h2>
        <p>
          При оформлении заказа обрабатываются только данные, необходимые для связи и доставки:
          имя, контактный телефон или профиль в мессенджере, город и адрес пункта выдачи/доставки.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-2xl font-medium text-ink">3. Цели и хранение</h2>
        <p>
          Данные используются исключительно для подтверждения наличия, расчёта и отправки
          заказа. Для удаления или уточнения персональных данных достаточно написать на{' '}
          {SITE_CONFIG.email}.
        </p>
      </section>
    </div>
  );
}
