import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/products';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  cart: 'siri_handlooms_cart_v1',
  wishlist: 'siri_handlooms_wishlist_v1',
  orders: 'siri_handlooms_orders_v1',
  coupon: 'siri_handlooms_coupon_v1',
};

const FREE_SHIPPING_THRESHOLD = 1999;
const SHIPPING_FEE = 100;

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [backendReady, setBackendReady] = useState(false);

  const [cart, setCart] = useState(() => loadJSON(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState(() => loadJSON(STORAGE_KEYS.wishlist, []));
  const [orders, setOrders] = useState(() => loadJSON(STORAGE_KEYS.orders, []));
  const [appliedCoupon, setAppliedCoupon] = useState(() => loadJSON(STORAGE_KEYS.coupon, null));
  const [user, setUser] = useState(null);

  // UI Drawers / Modals
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [activePolicy, setActivePolicy] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Toast helper
  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Keep local verified catalog (src/data/products.js) so stale DB rows don't overwrite images/prices
  const refreshProducts = useCallback(async () => {
    setProducts(FALLBACK_PRODUCTS);
    try {
      await apiFetch('/api/products');
      setBackendReady(true);
    } catch {
      // Keep local catalog if backend server isn't running
      setBackendReady(false);
    }
  }, []);

  // Restore authenticated session & orders from PostgreSQL
  const refreshSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const me = await apiFetch('/api/auth/me');
      setUser(me.user);
      const ordData = await apiFetch('/api/orders/my');
      if (Array.isArray(ordData?.orders)) {
        setOrders(ordData.orders);
      }
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
    refreshSession();
  }, [refreshProducts, refreshSession]);

  // Persist local mirror for instantaneous hydration
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.coupon, JSON.stringify(appliedCoupon));
  }, [appliedCoupon]);

  // Cart actions (synced to PostgreSQL `/api/cart` when backend is online)
  const addToCart = useCallback(
    (product, quantity = 1, openDrawer = true, chosenVariant = null) => {
      const variant =
        chosenVariant ||
        product.variants?.find((v) => v.isDefault) ||
        product.variants?.[0] ||
        null;
      const sku = variant?.sku || product.sku;
      const variantId = variant?.id || product.defaultVariantId || null;
      const unitPrice = variant?.priceInr ?? product.price;
      const originalPrice = variant?.originalPriceInr ?? product.originalPrice;
      const fabric = variant?.fabric || product.fabric;
      const length = variant?.length || product.length;
      const maxStock = variant?.stockQty ?? product.stock ?? 10;

      if (maxStock <= 0) {
        showToast(`Sorry, "${product.name}" (${sku}) is currently out of stock.`, 'info');
        return;
      }

      const itemKey = sku || product.id;

      setCart((prev) => {
        const existing = prev.find((i) => (i.sku || i.id) === itemKey);
        if (existing) {
          const nextQty = Math.min(existing.quantity + quantity, maxStock);
          return prev.map((i) =>
            (i.sku || i.id) === itemKey ? { ...i, quantity: nextQty, stockQty: maxStock } : i
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            sku,
            variantId,
            name: product.name,
            price: unitPrice,
            originalPrice,
            fabric,
            length,
            color: product.color,
            image: product.images[0],
            categoryLabel: product.categoryLabel,
            stockQty: maxStock,
            quantity: Math.min(quantity, maxStock),
          },
        ];
      });

      if (backendReady && (variantId || sku)) {
        apiFetch('/api/cart', {
          method: 'POST',
          body: { variantId: variantId || undefined, sku, quantity },
        }).catch(() => {});
      }

      showToast(`Added "${product.name}" to your bag`);
      if (openDrawer) setIsCartOpen(true);
    },
    [backendReady, showToast]
  );

  const updateQuantity = useCallback(
    (itemKey, delta) => {
      setCart((prev) => {
        const next = [];
        for (const item of prev) {
          const key = item.sku || item.id;
          if (key !== itemKey && item.id !== itemKey) {
            next.push(item);
            continue;
          }
          const max = item.stockQty ?? 20;
          const q = Math.min(item.quantity + delta, max);
          if (q > 0) {
            next.push({ ...item, quantity: q });
            if (backendReady && item.variantId) {
              apiFetch(`/api/cart/${item.variantId}`, {
                method: 'PATCH',
                body: { quantity: q },
              }).catch(() => {});
            }
          } else if (backendReady && item.variantId) {
            apiFetch(`/api/cart/${item.variantId}`, { method: 'DELETE' }).catch(() => {});
          }
        }
        return next;
      });
    },
    [backendReady]
  );

  const removeFromCart = useCallback(
    (itemKey) => {
      setCart((prev) => {
        const target = prev.find((i) => (i.sku || i.id) === itemKey || i.id === itemKey);
        if (target) {
          showToast(`Removed "${target.name}" from bag`, 'info');
          if (backendReady && target.variantId) {
            apiFetch(`/api/cart/${target.variantId}`, { method: 'DELETE' }).catch(() => {});
          }
        }
        return prev.filter((i) => (i.sku || i.id) !== itemKey && i.id !== itemKey);
      });
    },
    [backendReady, showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  // Wishlist actions (synced to PostgreSQL `/api/wishlist/toggle`)
  const toggleWishlist = useCallback(
    (product) => {
      setWishlist((prev) => {
        const exists = prev.some((id) => id === product.id);
        if (exists) {
          showToast('Removed from wishlist', 'info');
          return prev.filter((id) => id !== product.id);
        }
        showToast(`Saved "${product.name}" to wishlist`);
        return [...prev, product.id];
      });

      if (backendReady) {
        apiFetch('/api/wishlist/toggle', {
          method: 'POST',
          body: { slug: product.id },
        }).catch(() => {});
      }
    },
    [backendReady, showToast]
  );

  const isWishlisted = useCallback((productId) => wishlist.includes(productId), [wishlist]);

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  // Totals
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  const discount = useMemo(() => {
    if (!appliedCoupon || subtotal === 0) return 0;
    if (appliedCoupon.minSubtotalInr && subtotal < appliedCoupon.minSubtotalInr) return 0;
    if (appliedCoupon.discountType === 'flat') {
      return Math.min(appliedCoupon.discountValue, subtotal);
    }
    const pct = appliedCoupon.discountPercent ?? appliedCoupon.discountValue ?? 0;
    const raw = Math.round((subtotal * pct) / 100);
    return appliedCoupon.maxDiscountInr ? Math.min(raw, appliedCoupon.maxDiscountInr) : raw;
  }, [appliedCoupon, subtotal]);

  const shippingFee = useMemo(() => {
    if (subtotal === 0) return 0;
    return SHIPPING_FEE;
  }, [subtotal]);

  const grandTotal = useMemo(
    () => Math.max(0, subtotal - discount + shippingFee),
    [subtotal, discount, shippingFee]
  );

  const amountToFreeShipping = 0;

  // Server-validated Coupon Apply
  const applyCoupon =
