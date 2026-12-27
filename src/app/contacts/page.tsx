import React from 'react';
import { Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';

export default function ContactsPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Связь с нами</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-ink">Контакты</h1>
        <p className="text-base text-muted">
          Самый быстрый способ уточнить наличие в зале магазина, размер или детали доставки —
          написать нам в Telegram или ВКонтакте.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-card bg-milk border border-sand space-y-4">
          <h2 className="font-serif text-2xl font-medium text-ink">Мессенджеры и почта</h2>
          <div className="space-y-3">
            <a
              href={SITE_CONFIG.telegramUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-btn bg-ink text-milk hover:bg-ink/90 transition-colors"
            >
              <Send className="w-5 h-5" />
              <div>
                <p className="text-sm font-medium">Telegram {SITE_CONFIG.telegramHandle}</p>
                <p className="text-xs text-milk/75">Быстрые ответы по заказам и наличию</p>
              </div>
            </a>

            <a
              href={SITE_CONFIG.vkMessagesUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-btn bg-linen border border-sand hover:bg-oat transition-colors"
            >
              <MessageCircle className="w-5 h-5 text-flax" />
              <div>
                <p className="text-sm font-medium text-ink">Сообщество ВКонтакте</p>
                <p className="text-xs text-muted">vk.com/linen44</p>
              </div>
            </a>

            <a
              href={`mailto:${SITE_CONFIG.email}`}
              className="flex items-center gap-3 p-3.5 rounded-btn bg-linen border border-sand hover:bg-oat transition-colors"
            >
              <Mail className="w-5 h-5 text-terracotta" />
              <div>
                <p className="text-sm font-medium text-ink">{SITE_CONFIG.email}</p>
                <p className="text-xs text-muted">Для обращений и документов</p>
              </div>
            </a>
          </div>
        </div>

        <div className="p-6 rounded-card bg-milk border border-sand space-y-4">
          <h2 className="font-serif text-2xl font-medium text-ink">Офлайн-магазин и реквизиты</h2>
          <div className="space-y-3 text-sm text-ink/90">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-terracotta shrink-0 mt-1" />
              <div>
                <p className="font-medium">{SITE_CONFIG.address}</p>
                <p className="text-xs text-muted">{SITE_CONFIG.hours}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-terracotta shrink-0" />
              <a href={SITE_CONFIG.phoneHref} className="hover:underline">
                {SITE_CONFIG.phone}
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-sand text-xs text-muted space-y-1">
            <p className="font-medium text-ink">Реквизиты продавца</p>
            <p>{SITE_CONFIG.legal.owner}</p>
            <p>ИНН: {SITE_CONFIG.legal.inn}</p>
            <p>Фактический адрес: {SITE_CONFIG.address}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
