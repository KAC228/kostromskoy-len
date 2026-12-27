'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';

export function CartToast() {
  const { lastAddedItem, dismissToast, setCartOpen } = useStore();

  if (!lastAddedItem) return null;

  return (
    <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:w-96 animate-toast-in">
      <div className="rounded-2xl bg-milk border border-sand shadow-lg p-3.5 sm:p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-8 h-8 rounded-full bg-sage/15 text-sage flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink">Добавлено в корзину</p>
            <p className="text-xs text-muted truncate">{lastAddedItem.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              dismissToast();
              setCartOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-terracotta text-milk text-xs font-medium hover:bg-terracotta-dark transition-colors"
          >
            Открыть
          </button>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Скрыть уведомление"
            className="p-1 text-muted hover:text-ink"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
