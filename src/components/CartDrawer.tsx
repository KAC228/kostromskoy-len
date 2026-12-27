'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { assetPath } from '@/lib/paths';
import { formatPrice } from '@/lib/shipping';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateQty,
    removeFromCart,
    cartSubtotal,
    cartWeightKg,
    hasConfirmItems,
    city,
    setCityModalOpen,
    minShippingQuote,
    products,
    addToCart,
  } = useStore();

  const upsellItems = useMemo(() => {
    const inCart = new Set(cart.map((c) => c.productId));
    return products
      .filter((p) => p.fulfillment === 'instant' && !inCart.has(p.id))
      .slice(0, 3);
  }, [cart, products]);

  if (!cartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm flex justify-end"
      onClick={() => setCartOpen(false)}
    >
      <div
        className="w-full max-w-md h-full bg-milk border-l border-sand flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка корзины */}
        <div className="px-5 py-4 border-b border-sand flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-terracotta" />
            <h2 className="font-serif text-2xl font-medium text-ink">Корзина</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Закрыть корзину"
            className="p-2 rounded-btn text-muted hover:bg-oat transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Содержимое */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="py-12 text-center space-y-4">
              <img
                src={assetPath('/cats/cat-basket.webp')}
                alt="Рыжий кот в корзинке"
                className="w-28 h-auto mx-auto object-contain"
              />
              <h3 className="font-serif text-2xl text-ink">Корзина пока пуста</h3>
              <p className="text-sm text-muted max-w-xs mx-auto">
                Рыжий кот уже ждёт, чтобы помочь выбрать тёплое льняное одеяло или комплект для
                вашего дома.
              </p>
              <Link
                href="/catalog"
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-btn bg-terracotta text-milk text-sm font-medium hover:bg-terracotta-dark transition-colors"
              >
                <span>Открыть каталог</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              {hasConfirmItems && (
                <div className="p-3.5 rounded-btn bg-oat/80 border border-sand text-xs text-ink leading-relaxed">
                  В корзине есть изделия из зала магазина в Костроме. После оформления заказа
                  продавец проверит наличие на полке и пришлёт ссылку на оплату с уже
                  рассчитанной доставкой.
                </div>
              )}

              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.sizeLabel}`}
                    className="flex gap-3 p-3 rounded-btn bg-linen border border-sand/80"
                  >
                    <img
                      src={assetPath(item.image)}
                      alt={item.name}
                      className="w-16 h-20 rounded-lg object-cover shrink-0 bg-oat"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/product/${item.productId}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-medium text-ink hover:text-terracotta line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-muted mt-0.5">
                        {item.sizeLabel} ·{' '}
                        {item.fulfillment === 'instant' ? 'в наличии' : 'из зала магазина'}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-sand bg-milk">
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.sizeLabel, -1)}
                            className="p-1.5 text-muted hover:text-ink"
                            aria-label="Уменьшить"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-medium text-ink">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.sizeLabel, 1)}
                            className="p-1.5 text-muted hover:text-ink"
                            aria-label="Увеличить"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId, item.sizeLabel)}
                            className="p-1 text-muted hover:text-terracotta"
                            aria-label="Удалить"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Допродажи в корзине */}
              {upsellItems.length > 0 && (
                <div className="pt-3 border-t border-sand">
                  <p className="text-xs uppercase tracking-wider text-muted mb-2.5">
                    С этим часто берут
                  </p>
                  <div className="space-y-2">
                    {upsellItems.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-btn bg-linen/60 border border-sand/60"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={assetPath(u.images[0])}
                            alt={u.name}
                            className="w-10 h-12 rounded object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-ink truncate">{u.name}</p>
                            <p className="text-xs text-muted">{formatPrice(u.price)}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            addToCart({
                              productId: u.id,
                              name: u.name,
                              price: u.sizes[0]?.price || u.price,
                              sizeLabel: u.sizes[0]?.label || 'Стандарт',
                              quantity: 1,
                              image: u.images[0],
                              weightKg: u.weightKg,
                              fulfillment: u.fulfillment,
                            })
                          }
                          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-milk border border-sand text-xs font-medium text-ink hover:bg-oat"
                        >
                          + Добавить
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Подвал корзины */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-sand bg-linen/70 space-y-3">
            <div className="flex items-center justify-between text-xs text-muted">
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="inline-flex items-center gap-1 hover:text-ink underline decoration-sand underline-offset-2"
              >
                <MapPin className="w-3.5 h-3.5 text-terracotta" />
                <span>Доставка в г. {city} (~{cartWeightKg.toFixed(1)} кг)</span>
              </button>
              <span className="font-medium text-ink">
                {minShippingQuote === 0 ? 'Бесплатно' : `от ${formatPrice(minShippingQuote)}`}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Товары на сумму</span>
              <span className="text-xl font-semibold text-ink">{formatPrice(cartSubtotal)}</span>
            </div>

            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="w-full py-3.5 px-5 rounded-btn bg-terracotta hover:bg-terracotta-dark text-milk text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <span>Оформить заказ</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
