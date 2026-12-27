'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, NotifyRequest, OrderRecord } from '@/types/catalog';
import { applyOverrides, BASE_CATALOG, type CatalogOverrides } from '@/lib/catalog';
import { calculateShippingQuotes } from '@/lib/shipping';

interface StoreContextValue {
  cart: CartItem[];
  city: string;
  cityDetected: boolean;
  setCity: (city: string) => void;
  addToCart: (item: CartItem) => void;
  updateQty: (productId: string, sizeLabel: string, delta: number) => void;
  removeFromCart: (productId: string, sizeLabel: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;
  cartWeightKg: number;
  hasConfirmItems: boolean;
  hasInstantItems: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  lastAddedItem: { name: string; ts: number } | null;
  dismissToast: () => void;
  cityModalOpen: boolean;
  setCityModalOpen: (open: boolean) => void;
  catalogOverrides: CatalogOverrides;
  updateCatalogOverride: (
    id: string,
    patch: { price?: number; stock?: number | null; fulfillment?: 'instant' | 'confirm' }
  ) => void;
  bulkUpdateOverrides: (overrides: CatalogOverrides) => void;
  resetOverrides: () => void;
  orders: OrderRecord[];
  addOrder: (order: Omit<OrderRecord, 'id' | 'createdAt'>) => OrderRecord;
  updateOrderStatus: (orderId: string, status: OrderRecord['status']) => void;
  notifyRequests: NotifyRequest[];
  notifyTarget: { productId: string; productName: string; sizeLabel?: string } | null;
  openNotifyModal: (target: { productId: string; productName: string; sizeLabel?: string }) => void;
  closeNotifyModal: () => void;
  addNotifyRequest: (req: Omit<NotifyRequest, 'id' | 'createdAt'>) => NotifyRequest;
  products: ReturnType<typeof applyOverrides>;
  minShippingQuote: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const LS_CART = 'ddl_cart_v1';
const LS_CITY = 'ddl_city_v1';
const LS_OVERRIDES = 'ddl_catalog_overrides_v1';
const LS_ORDERS = 'ddl_orders_v1';
const LS_NOTIFY = 'ddl_notify_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [city, setCityState] = useState<string>('Москва');
  const [cityDetected, setCityDetected] = useState<boolean>(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState<{ name: string; ts: number } | null>(null);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [catalogOverrides, setCatalogOverrides] = useState<CatalogOverrides>({});
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notifyRequests, setNotifyRequests] = useState<NotifyRequest[]>([]);
  const [notifyTarget, setNotifyTarget] = useState<{
    productId: string;
    productName: string;
    sizeLabel?: string;
  } | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Загрузка из localStorage + автоопределение города по IP
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(LS_CART);
      if (savedCart) setCart(JSON.parse(savedCart));

      const savedOverrides = localStorage.getItem(LS_OVERRIDES);
      if (savedOverrides) setCatalogOverrides(JSON.parse(savedOverrides));

      const savedOrders = localStorage.getItem(LS_ORDERS);
      if (savedOrders) setOrders(JSON.parse(savedOrders));

      const savedNotify = localStorage.getItem(LS_NOTIFY);
      if (savedNotify) setNotifyRequests(JSON.parse(savedNotify));

      const savedCity = localStorage.getItem(LS_CITY);
      if (savedCity) {
        setCityState(savedCity);
        setCityDetected(true);
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        fetch('https://ipwho.is/?lang=ru', { signal: controller.signal })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && data.success && data.city) {
              setCityState(data.city);
              localStorage.setItem(LS_CITY, data.city);
            }
            setCityDetected(true);
          })
          .catch(() => {
            setCityDetected(true);
          })
          .finally(() => clearTimeout(timer));
      }
    } catch {
      // Игнорируем ошибки localStorage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_CART, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_OVERRIDES, JSON.stringify(catalogOverrides));
    } catch {}
  }, [catalogOverrides, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_ORDERS, JSON.stringify(orders));
    } catch {}
  }, [orders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_NOTIFY, JSON.stringify(notifyRequests));
    } catch {}
  }, [notifyRequests, hydrated]);

  const setCity = useCallback((nextCity: string) => {
    const clean = nextCity.trim() || 'Москва';
    setCityState(clean);
    setCityDetected(true);
    try {
      localStorage.setItem(LS_CITY, clean);
    } catch {}
  }, []);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (x) => x.productId === item.productId && x.sizeLabel === item.sizeLabel
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + item.quantity };
        return copy;
      }
      return [...prev, item];
    });
    setLastAddedItem({ name: item.name, ts: Date.now() });
  }, []);

  const dismissToast = useCallback(() => setLastAddedItem(null), []);

  useEffect(() => {
    if (!lastAddedItem) return;
    const t = setTimeout(() => setLastAddedItem(null), 3500);
    return () => clearTimeout(t);
  }, [lastAddedItem]);

  const updateQty = useCallback((productId: string, sizeLabel: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.sizeLabel === sizeLabel
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: string, sizeLabel: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.sizeLabel === sizeLabel))
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const updateCatalogOverride = useCallback(
    (
      id: string,
      patch: { price?: number; stock?: number | null; fulfillment?: 'instant' | 'confirm' }
    ) => {
      setCatalogOverrides((prev) => ({
        ...prev,
        [id]: { ...(prev[id] || {}), ...patch },
      }));
    },
    []
  );

  const bulkUpdateOverrides = useCallback((overrides: CatalogOverrides) => {
    setCatalogOverrides((prev) => ({ ...prev, ...overrides }));
  }, []);

  const resetOverrides = useCallback(() => {
    setCatalogOverrides({});
    try {
      localStorage.removeItem(LS_OVERRIDES);
    } catch {}
  }, []);

  const addOrder = useCallback((orderInput: Omit<OrderRecord, 'id' | 'createdAt'>): OrderRecord => {
    const record: OrderRecord = {
      ...orderInput,
      id: 'DDL-' + Math.floor(100000 + Math.random() * 900000),
      createdAt: new Date().toISOString(),
    };
    setOrders((prev) => [record, ...prev]);
    return record;
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderRecord['status']) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }, []);

  const openNotifyModal = useCallback(
    (target: { productId: string; productName: string; sizeLabel?: string }) => {
      setNotifyTarget(target);
    },
    []
  );

  const closeNotifyModal = useCallback(() => setNotifyTarget(null), []);

  const addNotifyRequest = useCallback(
    (reqInput: Omit<NotifyRequest, 'id' | 'createdAt'>): NotifyRequest => {
      const record: NotifyRequest = {
        ...reqInput,
        id: 'NTF-' + Math.floor(10000 + Math.random() * 90000),
        createdAt: new Date().toISOString(),
      };
      setNotifyRequests((prev) => [record, ...prev]);
      return record;
    },
    []
  );

  const products = useMemo(
    () => applyOverrides(BASE_CATALOG, catalogOverrides),
    [catalogOverrides]
  );

  const cartCount = useMemo(() => cart.reduce((s, x) => s + x.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((s, x) => s + x.price * x.quantity, 0),
    [cart]
  );
  const cartWeightKg = useMemo(
    () => cart.reduce((s, x) => s + (x.weightKg || 1) * x.quantity, 0),
    [cart]
  );
  const hasConfirmItems = useMemo(
    () => cart.some((x) => x.fulfillment === 'confirm'),
    [cart]
  );
  const hasInstantItems = useMemo(
    () => cart.some((x) => x.fulfillment === 'instant'),
    [cart]
  );

  const minShippingQuote = useMemo(() => {
    const quotes = calculateShippingQuotes(city, cartWeightKg || 1.5);
    return Math.min(...quotes.map((q) => q.price));
  }, [city, cartWeightKg]);

  return (
    <StoreContext.Provider
      value={{
        cart,
        city,
        cityDetected,
        setCity,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        cartWeightKg,
        hasConfirmItems,
        hasInstantItems,
        cartOpen,
        setCartOpen,
        lastAddedItem,
        dismissToast,
        cityModalOpen,
        setCityModalOpen,
        catalogOverrides,
        updateCatalogOverride,
        bulkUpdateOverrides,
        resetOverrides,
        orders,
        addOrder,
        updateOrderStatus,
        notifyRequests,
        notifyTarget,
        openNotifyModal,
        closeNotifyModal,
        addNotifyRequest,
        products,
        minShippingQuote,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
