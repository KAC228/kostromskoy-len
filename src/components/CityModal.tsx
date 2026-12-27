'use client';

import React, { useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { POPULAR_CITIES } from '@/lib/shipping';
import { useStore } from '@/context/StoreContext';

export function CityModal() {
  const { city, setCity, cityModalOpen, setCityModalOpen } = useStore();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return POPULAR_CITIES;
    return POPULAR_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q)
    );
  }, [query]);

  if (!cityModalOpen) return null;

  const choose = (name: string) => {
    setCity(name);
    setQuery('');
    setCityModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-sm p-4"
      onClick={() => setCityModalOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-card bg-milk border border-sand p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-terracotta" />
            <h2 className="text-2xl font-medium text-ink">Город доставки</h2>
          </div>
          <button
            type="button"
            onClick={() => setCityModalOpen(false)}
            className="p-2 rounded-btn text-muted hover:bg-oat transition-colors"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-muted mb-4">
          Сейчас выбран город <strong className="text-ink">{city}</strong>. От него зависит
          предварительный расчёт доставки СДЭК, Почты России и Яндекс Доставки.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) choose(query.trim());
          }}
          className="relative mb-4"
        >
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Введите город (например, Москва, Казань, Екатеринбург)..."
            className="w-full pl-10 pr-24 py-2.5 rounded-btn bg-linen border border-sand text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-terracotta"
          />
          {query.trim() && (
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-[10px] bg-terracotta text-milk text-xs font-medium hover:bg-terracotta-dark"
            >
              Выбрать
            </button>
          )}
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
          {filtered.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => choose(c.name)}
              className={`text-left px-3 py-2 rounded-btn border text-sm transition-colors ${
                city.toLowerCase() === c.name.toLowerCase()
                  ? 'bg-terracotta/10 border-terracotta text-ink font-medium'
                  : 'bg-linen/70 border-sand/80 text-ink hover:bg-oat'
              }`}
            >
              <span className="block truncate">{c.name}</span>
              <span className="block text-[11px] text-muted truncate">{c.region}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
