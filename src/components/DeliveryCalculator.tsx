'use client';

import React, { useMemo } from 'react';
import { MapPin, Truck } from 'lucide-react';
import { calculateShippingQuotes, formatPrice } from '@/lib/shipping';
import { useStore } from '@/context/StoreContext';

export function DeliveryCalculator({
  weightKg = 2,
  selectedCarrierId,
  onSelectCarrier,
  compact = false,
}: {
  weightKg?: number;
  selectedCarrierId?: string;
  onSelectCarrier?: (carrierId: string, price: number, name: string) => void;
  compact?: boolean;
}) {
  const { city, setCityModalOpen } = useStore();

  const quotes = useMemo(() => calculateShippingQuotes(city, weightKg), [city, weightKg]);

  return (
    <div className="rounded-card bg-linen/80 border border-sand p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-terracotta" />
          <span className="text-sm font-medium text-ink">
            Расчёт доставки в г. {city}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCityModalOpen(true)}
          className="inline-flex items-center gap-1 text-xs text-terracotta hover:underline"
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Сменить город</span>
        </button>
      </div>

      <div className={compact ? 'space-y-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'}>
        {quotes.map((q) => {
          const isSelected = selectedCarrierId === q.carrierId;
          return (
            <button
              key={q.carrierId}
              type="button"
              onClick={() => onSelectCarrier?.(q.carrierId, q.price, q.carrierName)}
              className={`w-full text-left p-3 rounded-btn border transition-colors ${
                onSelectCarrier
                  ? isSelected
                    ? 'bg-milk border-terracotta ring-1 ring-terracotta/40'
                    : 'bg-milk/70 border-sand hover:border-terracotta/50'
                  : 'bg-milk/70 border-sand cursor-default'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-sm font-medium text-ink block">{q.carrierName}</span>
                  <span className="text-xs text-muted block">{q.method} · {q.eta}</span>
                </div>
                <span className="text-sm font-semibold text-ink shrink-0">
                  {q.price === 0 ? 'Бесплатно' : formatPrice(q.price)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-muted leading-relaxed">
        Ориентировочная стоимость рассчитана по весу ({weightKg.toFixed(1)} кг) и тарифной зоне.
        Цена фиксируется при оформлении заказа и не меняется после оплаты.
      </p>
    </div>
  );
}
