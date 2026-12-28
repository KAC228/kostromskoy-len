'use client';

import React, { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { CATEGORIES } from '@/lib/site-config';
import { assetPath } from '@/lib/paths';
import { getCategoryLabel } from '@/lib/catalog';
import type { CategorySlug, FulfillmentType, Product, ProductSize } from '@/types/catalog';

interface AdminProductModalProps {
  mode: 'create' | 'edit';
  product?: Product;
  hasOverride?: boolean;
  onClose: () => void;
  onSaveCreate: (product: Product) => void;
  onSaveEdit: (product: Product) => void;
  onDeleteCustom?: (id: string) => void;
  onResetOverride?: (id: string) => void;
}

const DEFAULT_FALLBACK_BY_CAT: Record<CategorySlug, string> = {
  blankets: '/store/cat-blankets.webp',
  pillows: '/store/cat-pillows.webp',
  bedding: '/store/cat-bedding.webp',
  plaids: '/store/cat-plaids.webp',
  table: '/store/cat-table.webp',
  towels: '/store/cat-towels.webp',
  kitchen: '/store/cat-kitchen.webp',
  home: '/store/window-tea.webp',
};

async function compressFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не удалось прочитать изображение'));
      img.onload = () => {
        const maxSide = 720;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL('image/webp', 0.72);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminProductModal({
  mode,
  product,
  hasOverride,
  onClose,
  onSaveCreate,
  onSaveEdit,
  onDeleteCustom,
  onResetOverride,
}: AdminProductModalProps) {
  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState<CategorySlug>(product?.category || 'bedding');
  const [price, setPrice] = useState<string>(product ? String(product.price) : '3500');
  const [stock, setStock] = useState<string>(
    product ? (product.stock === null ? '' : String(product.stock)) : '5'
  );
  const [fulfillment, setFulfillment] = useState<FulfillmentType>(
    product?.fulfillment || 'instant'
  );
  const [weightKg, setWeightKg] = useState<string>(product ? String(product.weightKg) : '1.5');
  const [composition, setComposition] = useState(
    product?.composition || '100% натуральный костромской лён'
  );
  const [description, setDescription] = useState(product?.description || '');
  const [hidden, setHidden] = useState<boolean>(Boolean(product?.hidden));

  const [sizes, setSizes] = useState<ProductSize[]>(
    product?.sizes?.length
      ? product.sizes.map((s) => ({ ...s }))
      : [{ label: 'Стандарт', price: Number(price) || 0 }]
  );
  const [colors, setColors] = useState<string[]>(product?.colors ? [...product.colors] : []);
  const [colorInput, setColorInput] = useState('');
  const [images, setImages] = useState<string[]>(product?.images ? [...product.images] : []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [error, setError] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handleAddColor = () => {
    const parts = colorInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setColors((prev) => {
      const next = [...prev];
      for (const c of parts) {
        if (!next.includes(c)) next.push(c);
      }
      return next;
    });
    setColorInput('');
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const uploaded = await Promise.all(files.slice(0, 6).map(compressFileToDataUrl));
      setImages((prev) => [...prev, ...uploaded]);
    } catch {
      setError('Не удалось обработать одно из изображений.');
    }
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setImageUrlInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Укажите название товара.');
      return;
    }

    const parsedPrice = Math.max(0, Number(price) || 0);
    const cleanedSizes = sizes
      .map((s) => ({
        label: s.label.trim(),
        price: Math.max(0, Number(s.price) || parsedPrice),
      }))
      .filter((s) => s.label.length > 0);

    const finalSizes =
      cleanedSizes.length > 0 ? cleanedSizes : [{ label: 'Стандарт', price: parsedPrice }];
    const finalPrice = parsedPrice || finalSizes[0].price;
    const finalImages =
      images.length > 0 ? images : [DEFAULT_FALLBACK_BY_CAT[category] || '/store/cat-bedding.webp'];

    // Подхватываем несохранённый ввод расцветки, если пользователь забыл нажать «Добавить»
    const extraColors = colorInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !colors.includes(s));
    const finalColors = [...colors, ...extraColors];

    const finalStock = stock.trim() === '' ? null : Math.max(0, Number(stock) || 0);
    const finalWeight = Math.max(0.1, Number(weightKg.replace(',', '.')) || 1.2);

    const result: Product = {
      id: product?.id || `site-${Date.now().toString().slice(-6)}`,
      name: cleanName,
      price: finalPrice,
      category,
      categoryLabel: getCategoryLabel(category),
      vkCategory: product?.vkCategory || getCategoryLabel(category),
      fulfillment,
      stock: finalStock,
      weightKg: finalWeight,
      composition: composition.trim() || '100% натуральный костромской лён',
      sizes: finalSizes,
      colors: finalColors,
      description: description.trim(),
      images: finalImages,
      video: product?.video || null,
      vkUrl: product?.vkUrl || '',
      featured: product?.featured || false,
      relatedIds: product?.relatedIds || [],
      hidden,
      isCustom: mode === 'create' ? true : product?.isCustom,
    };

    if (mode === 'create') {
      onSaveCreate(result);
    } else {
      onSaveEdit(result);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-milk border border-sand rounded-2xl shadow-2xl my-auto max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-sand flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink">
              {mode === 'create' ? 'Новый товар на сайте' : 'Редактирование товара'}
            </h2>
            {product && (
              <p className="text-xs text-muted mt-0.5">
                ID: {product.id} {product.isCustom ? '· Создан на сайте' : '· Выгружен из ВК'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-2 rounded-btn text-muted hover:bg-oat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 text-sm">
          {error && (
            <div className="p-3 rounded-btn bg-terracotta/10 border border-terracotta/30 text-xs text-terracotta">
              {error}
            </div>
          )}

          {/* Основные поля */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs text-muted mb-1">Название товара *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: КПБ льняной «Шалфей»"
                className="w-full px-3.5 py-2 rounded-btn bg-linen border border-sand text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs text-muted mb-1">Категория</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategorySlug)}
                className="w-full px-3 py-2 rounded-btn bg-linen border border-sand text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-muted mb-1">Базовая цена, ₽</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-btn bg-linen border border-sand text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-muted mb-1">
                Остаток (пусто = зал магазина, 0 = закончился)
              </label>
              <input
                type="number"
                min={0}
                placeholder="Зал магазина"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3 py-2 rounded-btn bg-linen border border-sand text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs text-muted mb-1">Формат заказа</label>
                <select
                  value={fulfillment}
                  onChange={(e) => setFulfillment(e.target.value as FulfillmentType)}
                  className="w-full px-2.5 py-2 rounded-btn bg-linen border border-sand text-xs"
                >
                  <option value="instant">Оплата сразу</option>
                  <option value="confirm">Зал магазина</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Вес, кг</label>
                <input
                  type="text"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-btn bg-linen border border-sand text-xs"
                />
              </div>
            </div>
          </div>

          {/* Размеры и цены */}
          <div className="space-y-2.5 pt-2 border-t border-sand">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium uppercase tracking-wider text-muted">
                Размеры и цены
              </label>
              <button
                type="button"
                onClick={() =>
                  setSizes((prev) => [...prev, { label: '', price: Number(price) || 0 }])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить размер</span>
              </button>
            </div>
            <div className="space-y-2">
              {sizes.map((s, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={s.label}
                    onChange={(e) =>
                      setSizes((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item))
                      )
                    }
                    placeholder="Например: 1.5-спальное или 150×210 см"
                    className="flex-1 px-3 py-1.5 rounded-btn bg-linen border border-sand text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={s.price}
                    onChange={(e) =>
                      setSizes((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, price: Number(e.target.value) || 0 } : item
                        )
                      )
                    }
                    placeholder="Цена"
                    className="w-28 px-3 py-1.5 rounded-btn bg-linen border border-sand text-xs"
                  />
                  {sizes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSizes((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Удалить размер"
                      className="p-1.5 text-muted hover:text-terracotta"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Расцветки */}
          <div className="space-y-2.5 pt-2 border-t border-sand">
            <label className="block text-xs font-medium uppercase tracking-wider text-muted">
              Расцветки (можно через запятую)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={colorInput}
                onChange={(e) => setColorInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddColor();
                  }
                }}
                placeholder="Например: Натуральный лён, Молочный, Шалфей"
                className="flex-1 px-3 py-1.5 rounded-btn bg-linen border border-sand text-xs"
              />
              <button
                type="button"
                onClick={handleAddColor}
                className="px-3.5 py-1.5 rounded-btn bg-oat hover:bg-sand/70 text-ink text-xs font-medium"
              >
                Добавить
              </button>
            </div>
            {colors.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {colors.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-oat border border-sand text-xs text-ink"
                  >
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() => setColors((prev) => prev.filter((x) => x !== c))}
                      aria-label={`Удалить расцветку ${c}`}
                      className="text-muted hover:text-terracotta"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Фотографии */}
          <div className="space-y-2.5 pt-2 border-t border-sand">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium uppercase tracking-wider text-muted">
                Фотографии товара
              </label>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadPhotos}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-btn bg-oat hover:bg-sand/70 text-ink text-xs font-medium"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Загрузить с устройства</span>
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Или вставьте ссылку / путь к фото (например /store/cat-bedding.webp)"
                className="flex-1 px-3 py-1.5 rounded-btn bg-linen border border-sand text-xs"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-1.5 rounded-btn bg-oat hover:bg-sand/70 text-ink text-xs font-medium"
              >
                Добавить
              </button>
            </div>

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {images.map((img, idx) => (
                  <div
                    key={`${img.slice(0, 40)}-${idx}`}
                    className="relative w-16 h-20 rounded-lg overflow-hidden border border-sand bg-oat"
                  >
                    <img
                      src={assetPath(img)}
                      alt={`Фото ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Удалить фото"
                      className="absolute top-0.5 right-0.5 p-0.5 rounded bg-ink/75 text-milk"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Состав, описание и видимость */}
          <div className="space-y-3 pt-2 border-t border-sand">
            <div>
              <label className="block text-xs text-muted mb-1">Состав</label>
              <input
                type="text"
                value={composition}
                onChange={(e) => setComposition(e.target.value)}
                className="w-full px-3 py-1.5 rounded-btn bg-linen border border-sand text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-muted mb-1">Описание</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Опишите ткань, уход, размеры и особенности..."
                className="w-full px-3 py-2 rounded-btn bg-linen border border-sand text-xs"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={hidden}
                onChange={(e) => setHidden(e.target.checked)}
                className="accent-terracotta"
              />
              <span>Скрыть товар с витрины сайта (оставить только в кабинете)</span>
            </label>
          </div>

          {/* Кнопки */}
          <div className="pt-3 border-t border-sand flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {mode === 'edit' && product?.isCustom && onDeleteCustom && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustom(product.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-btn text-xs text-terracotta hover:bg-terracotta/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Удалить товар</span>
                </button>
              )}
              {mode === 'edit' && !product?.isCustom && hasOverride && onResetOverride && product && (
                <button
                  type="button"
                  onClick={() => {
                    onResetOverride(product.id);
                    onClose();
                  }}
                  className="px-3 py-2 rounded-btn text-xs text-muted hover:text-ink"
                >
                  Вернуть данные из ВК
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-btn bg-linen border border-sand text-xs font-medium text-ink"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-btn bg-terracotta hover:bg-terracotta-dark text-milk text-xs font-medium"
              >
                {mode === 'create' ? 'Добавить на сайт' : 'Сохранить изменения'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
