'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Copy, Send, ShoppingBag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { calculateShippingQuotes, formatPrice } from '@/lib/shipping';
import { DeliveryCalculator } from '@/components/DeliveryCalculator';
import { SITE_CONFIG } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';
import type { OrderRecord } from '@/types/catalog';

export default function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    cartWeightKg,
    hasConfirmItems,
    city,
    clearCart,
    addOrder,
  } = useStore();

  const quotes = useMemo(
    () => calculateShippingQuotes(city, cartWeightKg || 1.5),
    [city, cartWeightKg]
  );

  const [carrierId, setCarrierId] = useState(quotes[0]?.carrierId || 'cdek-pvz');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [contactChannel, setContactChannel] = useState<'telegram' | 'vk' | 'phone'>('telegram');
  const [addressOrPvz, setAddressOrPvz] = useState('');
  const [comment, setComment] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(true);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!quotes.some((q) => q.carrierId === carrierId) && quotes[0]) {
      setCarrierId(quotes[0].carrierId);
    }
  }, [quotes, carrierId]);

  const selectedQuote = quotes.find((q) => q.carrierId === carrierId) || quotes[0];
  const deliveryPrice = selectedQuote ? selectedQuote.price : 0;
  const total = cartSubtotal + deliveryPrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerContact.trim() || !acceptedPrivacy || cart.length === 0) {
      return;
    }

    const order = addOrder({
      customerName: customerName.trim(),
      customerContact: customerContact.trim(),
      contactChannel,
      city,
      carrierId: selectedQuote.carrierId,
      carrierName: selectedQuote.carrierName,
      deliveryPrice,
      addressOrPvz: addressOrPvz.trim() || (selectedQuote.carrierId === 'pickup' ? 'Самовывоз' : 'Уточнить ПВЗ'),
      comment: comment.trim(),
      items: cart,
      subtotal: cartSubtotal,
      total,
      needsConfirm: hasConfirmItems,
      status: hasConfirmItems ? 'awaiting_confirm' : 'new',
    });

    setCreatedOrder(order);
    clearCart();
  };

  if (createdOrder) {
    const summaryText = [
      `Заказ ${createdOrder.id} («Дом да Лён»)`,
      `Имя: ${createdOrder.customerName}`,
      `Связь (${createdOrder.contactChannel}): ${createdOrder.customerContact}`,
      `Город: ${createdOrder.city}, ${createdOrder.carrierName} (${formatPrice(createdOrder.deliveryPrice)})`,
      `Адрес/ПВЗ: ${createdOrder.addressOrPvz}`,
      `Товары:`,
      ...createdOrder.items.map(
        (i) => `- ${i.name} (${i.sizeLabel}) × ${i.quantity} = ${formatPrice(i.price * i.quantity)}`
      ),
      `Итого с доставкой: ${formatPrice(createdOrder.total)}`,
    ].join('\n');

    return (
      <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
        <div className="rounded-card bg-milk border border-sand p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sage">
              <CheckCircle2 className="w-8 h-8 shrink-0" />
              <div>
                <p className="text-xs uppercase tracking-wider text-muted">Заказ оформлен</p>
                <h1 className="font-serif text-3xl font-medium text-ink">
                  Заказ {createdOrder.id}
                </h1>
              </div>
            </div>
            <img
              src={assetPath('/cats/cat-order.webp')}
              alt="Кот с упакованным льняным заказом"
              className="w-24 h-auto shrink-0"
            />
          </div>

          <p className="text-sm text-ink/90 leading-relaxed">
            {createdOrder.needsConfirm
              ? 'В заказе есть товары из зала магазина в Костроме. Продавец проверит наличие на полке и пришлёт вам готовую ссылку на оплату с уже зафиксированной ценой доставки.'
              : 'Заказ сохранён. Итоговая сумма с доставкой зафиксирована и не изменится. На боевом сервере здесь сразу откроется оплата картой и СБП, а сейчас заказ виден в админ-кабинете.'}
          </p>

          <div className="p-4 rounded-btn bg-linen border border-sand text-xs font-mono whitespace-pre-wrap text-ink">
            {summaryText}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(summaryText);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-btn bg-ink text-milk text-sm font-medium"
            >
              <Copy className="w-4 h-4" />
              <span>{copied ? 'Скопировано' : 'Скопировать состав заказа'}</span>
            </button>
            <a
              href={SITE_CONFIG.telegramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-btn bg-terracotta text-milk text-sm font-medium"
            >
              <Send className="w-4 h-4" />
              <span>Отправить в Telegram</span>
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-btn bg-milk border border-sand text-ink text-sm font-medium"
            >
              <span>Посмотреть в админке</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingBag className="w-10 h-10 text-terracotta mx-auto" />
        <h1 className="font-serif text-3xl text-ink">В корзине пока нет товаров</h1>
        <p className="text-sm text-muted">Добавьте изделия из каталога, чтобы рассчитать доставку и оформить заказ.</p>
        <Link
          href="/catalog"
          className="inline-block px-6 py-3 rounded-btn bg-terracotta text-milk text-sm font-medium"
        >
          Перейти в каталог
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <h1 className="font-serif text-3xl sm:text-4xl font-medium text-ink mb-8">
        Оформление заказа без регистрации
      </h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Контакты */}
          <div className="rounded-card bg-milk border border-sand p-5 sm:p-6 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-ink">1. Ваши контакты</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-muted mb-1">Имя *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Например, Анна"
                  className="w-full px-3.5 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Куда прислать трек / ссылку</label>
                <select
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value as typeof contactChannel)}
                  className="w-full px-3.5 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
                >
                  <option value="telegram">Telegram</option>
                  <option value="vk">ВКонтакте</option>
                  <option value="phone">Телефон / СМС</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-muted mb-1">Ник, ссылка на профиль или телефон *</label>
              <input
                type="text"
                required
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value)}
                placeholder="@username, vk.com/id... или +7..."
                className="w-full px-3.5 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
              />
            </div>
          </div>

          {/* Доставка */}
          <div className="rounded-card bg-milk border border-sand p-5 sm:p-6 space-y-4">
            <h2 className="font-serif text-2xl font-medium text-ink">2. Способ доставки</h2>
            <DeliveryCalculator
              weightKg={cartWeightKg}
              selectedCarrierId={carrierId}
              onSelectCarrier={(id) => setCarrierId(id)}
            />
            {carrierId !== 'pickup' && (
              <div>
                <label className="block text-xs text-muted mb-1">
                  Адрес пункта выдачи (ПВЗ) или улица, дом, квартира
                </label>
                <input
                  type="text"
                  value={addressOrPvz}
                  onChange={(e) => setAddressOrPvz(e.target.value)}
                  placeholder="Удобный ПВЗ СДЭК/Яндекс или почтовый индекс и адрес"
                  className="w-full px-3.5 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-muted mb-1">Комментарий к заказу</label>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Пожелания по цвету, времени или доставке"
                className="w-full px-3.5 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
              />
            </div>
          </div>
        </div>

        {/* Итого */}
        <div className="lg:col-span-5">
          <div className="rounded-card bg-milk border border-sand p-5 sm:p-6 space-y-4 sticky top-24">
            <h2 className="font-serif text-2xl font-medium text-ink">Ваш заказ</h2>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.sizeLabel}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={assetPath(item.image)}
                      alt={item.name}
                      className="w-10 h-12 rounded object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-ink truncate">{item.name}</p>
                      <p className="text-xs text-muted">
                        {item.sizeLabel} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-medium text-ink shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-sand space-y-2 text-sm">
              <div className="flex justify-between text-muted">
                <span>Товары ({cartWeightKg.toFixed(1)} кг)</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>{selectedQuote?.carrierName}</span>
                <span>{deliveryPrice === 0 ? 'Бесплатно' : formatPrice(deliveryPrice)}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold text-ink pt-2 border-t border-sand">
                <span>Итого к оплате</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {hasConfirmItems && (
              <div className="p-3 rounded-btn bg-oat/80 border border-sand text-xs text-ink leading-relaxed">
                В заказе есть изделия из зала магазина — сначала продавец подтвердит наличие на
                полке, после чего придёт ссылка на оплату именно на {formatPrice(total)}.
              </div>
            )}

            <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-0.5 accent-terracotta"
              />
              <span>
                Соглашаюсь с{' '}
                <Link href="/legal/privacy" className="underline">
                  политикой обработки персональных данных
                </Link>{' '}
                и{' '}
                <Link href="/legal/offer" className="underline">
                  публичной офертой
                </Link>
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-btn bg-terracotta hover:bg-terracotta-dark text-milk text-sm font-medium transition-colors"
            >
              {hasConfirmItems ? 'Отправить заказ на проверку наличия' : 'Оформить заказ'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
