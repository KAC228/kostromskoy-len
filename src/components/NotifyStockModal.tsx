'use client';

import React, { useState } from 'react';
import { Bell, CheckCircle2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function NotifyStockModal() {
  const { notifyTarget, closeNotifyModal, addNotifyRequest } = useStore();
  const [channel, setChannel] = useState<'telegram' | 'vk' | 'email'>('telegram');
  const [contact, setContact] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!notifyTarget) return null;

  const handleClose = () => {
    setSubmitted(false);
    setContact('');
    closeNotifyModal();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) return;
    addNotifyRequest({
      productId: notifyTarget.productId,
      productName: notifyTarget.productName,
      sizeLabel: notifyTarget.sizeLabel,
      channel,
      contact: contact.trim(),
    });
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-sm p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-milk border border-sand p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-2xl font-medium text-ink">Уведомить о поступлении</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрыть"
            className="p-2 rounded-xl text-muted hover:bg-oat transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-4 space-y-4 text-center">
            <CheckCircle2 className="w-10 h-10 text-sage mx-auto" />
            <div className="space-y-1">
              <p className="font-medium text-ink">Заявка сохранена</p>
              <p className="text-sm text-muted">
                Напишем вам, как только «{notifyTarget.productName}» снова появится в наличии.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3 rounded-xl bg-ink text-milk text-sm font-medium"
            >
              Понятно
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-muted">
              Товар <strong className="text-ink">{notifyTarget.productName}</strong> сейчас
              закончился. Оставьте контакт — сообщим, когда он снова появится.
            </p>

            <div>
              <label className="block text-xs text-muted mb-1">Куда прислать уведомление</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as typeof channel)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-oat/60 border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
              >
                <option value="telegram">Telegram</option>
                <option value="vk">ВКонтакте</option>
                <option value="email">E-mail</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-muted mb-1">Контакт *</label>
              <input
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={
                  channel === 'telegram'
                    ? '@username или телефон'
                    : channel === 'vk'
                    ? 'Ссылка на профиль ВК'
                    : 'example@mail.ru'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-oat/60 border border-sand text-sm text-ink focus:outline-none focus:border-terracotta"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-terracotta hover:bg-terracotta-dark text-milk text-sm font-medium transition-colors"
            >
              Сообщить мне
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
