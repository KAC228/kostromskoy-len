import React from 'react';
import Link from 'next/link';
import { MessageCircle, Send } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';

export function Footer() {
  return (
    <footer className="bg-oat/65 border-t border-sand mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Бренд и философия с котом */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <img
                src={assetPath('/logo.png')}
                alt="Дом да Лён"
                className="w-11 h-11 rounded-xl bg-milk p-1 border border-sand object-contain"
              />
              <div>
                <span className="font-serif text-2xl font-semibold text-ink block leading-none">
                  {SITE_CONFIG.brandName}
                </span>
                <span className="text-xs text-muted">Кострома · натуральный лён</span>
              </div>
            </Link>
            <p className="text-sm text-muted leading-relaxed">
              Семейный бренд текстиля из натурального костромского льна. Собственные коллекции
              одеял, подушек и постельного белья, а также отобранные изделия для дома в нашей
              лавке на Красных Рядах.
            </p>
            <p className="text-xs text-muted/85 italic">
              Рыжий кот на логотипе — наш главный хранитель домашнего уюта и мягкого льна.
            </p>
          </div>

          {/* Навигация */}
          <div>
            <h3 className="font-serif text-xl font-medium text-ink mb-3">Покупателям</h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link href="/catalog" className="hover:text-ink transition-colors">Весь каталог</Link></li>
              <li><Link href="/delivery" className="hover:text-ink transition-colors">Доставка и оплата</Link></li>
              <li><Link href="/care" className="hover:text-ink transition-colors">Уход за льном и FAQ</Link></li>
              <li><Link href="/reviews" className="hover:text-ink transition-colors">Отзывы покупателей</Link></li>
              <li><Link href="/store" className="hover:text-ink transition-colors">Магазин в Костроме</Link></li>
              <li><Link href="/about" className="hover:text-ink transition-colors">О бренде</Link></li>
            </ul>
          </div>

          {/* Быстрая связь */}
          <div>
            <h3 className="font-serif text-xl font-medium text-ink mb-3">Быстрая связь</h3>
            <p className="text-sm text-muted mb-3">
              Быстрее всего отвечаем и помогаем с выбором в мессенджерах:
            </p>
            <div className="flex flex-col gap-2.5 mb-4">
              <a
                href={SITE_CONFIG.telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-btn bg-ink text-milk text-sm font-medium hover:bg-ink/90 transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Написать в Telegram ({SITE_CONFIG.telegramHandle})</span>
              </a>
              <a
                href={SITE_CONFIG.vkMessagesUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-btn bg-milk border border-sand text-ink text-sm font-medium hover:bg-linen transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-flax" />
                <span>Сообщения ВКонтакте</span>
              </a>
            </div>
            <p className="text-xs text-muted">
              Почта: <a href={`mailto:${SITE_CONFIG.email}`} className="underline">{SITE_CONFIG.email}</a>
            </p>
          </div>

          {/* Магазин и реквизиты */}
          <div>
            <h3 className="font-serif text-xl font-medium text-ink mb-3">Магазин и реквизиты</h3>
            <div className="space-y-1.5 text-sm text-muted">
              <p className="text-ink font-medium">{SITE_CONFIG.address}</p>
              <p>{SITE_CONFIG.hours}</p>
              <p>
                Телефон лавки:{' '}
                <a href={SITE_CONFIG.phoneHref} className="hover:text-ink underline decoration-sand">
                  {SITE_CONFIG.phone}
                </a>
              </p>
              <div className="pt-2 text-xs text-muted/90 space-y-0.5">
                <p>{SITE_CONFIG.legal.owner}</p>
                <p>ИНН {SITE_CONFIG.legal.inn}</p>
              </div>
              <div className="pt-3 flex flex-wrap gap-3 text-xs">
                <Link href="/legal/offer" className="underline hover:text-ink">Оферта</Link>
                <Link href="/legal/privacy" className="underline hover:text-ink">Политика ПДн</Link>
                <Link href="/contacts" className="underline hover:text-ink">Контакты</Link>
                <Link href="/admin" className="underline hover:text-ink">Кабинет</Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-sand/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <span>© {new Date().getFullYear()} {SITE_CONFIG.brandName}. Натуральный костромской лён.</span>
          <div className="flex items-center gap-4">
            <a href={SITE_CONFIG.wildberriesUrl} target="_blank" rel="noreferrer" className="hover:text-ink">
              Мы на Wildberries
            </a>
            <a href={SITE_CONFIG.ozonUrl} target="_blank" rel="noreferrer" className="hover:text-ink">
              Мы на Ozon
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
