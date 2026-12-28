import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/products';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';
import { supabase, supabaseConfigStatus } from '../lib/supabase';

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

function generateOrderNumber() {
  const stamp = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `SH-${stamp}-${rand}`;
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

  const refreshProducts = useCallback(async () => {
    setProducts(FALLBACK_PRODUCTS);
    try {
      await apiFetch('/api/products');
      setBackendReady(true);
    } catch {
      setBackendReady(false);
    }
  }, []);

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

  const applyCoupon = useCallback(
    async (rawCode) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Please enter a promo code.' };
      try {
        const res = await apiFetch('/api/coupons/validate', {
          method: 'POST',
          body: { code, subtotalInr: subtotal },
        });
        const c = {
          code: res.coupon.code,
          discountType: res.coupon.discountType,
          discountValue: res.coupon.discountValue,
          discountPercent: res.coupon.discountType === 'percent' ? res.coupon.discountValue : null,
          minSubtotalInr: res.coupon.minSubtotalInr,
          label: res.coupon.description,
        };
        setAppliedCoupon(c);
        showToast(`Coupon ${c.code} verified & applied!`);
        return { ok: true, message: `${c.label} applied!` };
      } catch (err) {
        return { ok: false, message: err.message || 'Invalid coupon code.' };
      }
    },
    [subtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    showToast('Promo code removed', 'info');
  }, [showToast]);

  const placeServerOrder = useCallback(
    async ({ shippingAddress, paymentMethod, paymentRef, notes }) => {
      const normalizedAddress = {
        fullName: (shippingAddress.fullName || '').trim(),
        phone: (shippingAddress.phone || '').trim(),
        email: (shippingAddress.email || '').trim(),
        addressLine: (shippingAddress.addressLine || shippingAddress.address || '').trim(),
        city: (shippingAddress.city || '').trim(),
        state: (shippingAddress.state || '').trim(),
        pincode: (shippingAddress.pincode || '').trim(),
      };

      const orderNumber = generateOrderNumber();
      const estimatedDelivery = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toLocaleDateString(
        'en-IN',
        {
          weekday: 'short',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }
      );

      const orderItems = cart.map((item) => {
        const unitPrice = Math.max(0, Math.round(Number(item.price) || 0));
        const quantity = Math.max(1, Math.round(Number(item.quantity) || 1));
        return {
          id: item.id,
          sku: item.sku || String(item.id || 'SKU-NA'),
          variantId: item.variantId || null,
          name: item.name,
          fabric: item.fabric || 'Handloom',
          length: item.length || '6.2m',
          quantity,
          price: unitPrice,
          image: item.image || null,
        };
      });

      console.info('[Supabase Config]', supabaseConfigStatus);

      if (supabase) {
        const numericUserId =
          typeof user?.id === 'number'
            ? user.id
            : /^\d+$/.test(String(user?.id ?? ''))
              ? Number(user.id)
              : null;

        const isCod = paymentMethod === 'cod';
        const dbPaymentMethod = isCod ? 'cod' : 'razorpay';
        const dbPaymentStatus = isCod ? 'cod_pending' : 'pending';
        const dbFulfillmentStatus = isCod ? 'confirmed' : 'placed';

        const row = {
          order_number: orderNumber,
          user_id: numericUserId,
          customer_name: normalizedAddress.fullName,
          customer_email: normalizedAddress.email,
          customer_phone: normalizedAddress.phone,
          shipping_address_json: normalizedAddress,
          payment_method: dbPaymentMethod,
          payment_status: dbPaymentStatus,
          fulfillment_status: dbFulfillmentStatus,
          razorpay_payment_id: paymentRef || (isCod ? 'COD' : null),
          subtotal_inr: Math.max(0, Math.round(Number(subtotal) || 0)),
          discount_inr: Math.max(0, Math.round(Number(discount) || 0)),
          coupon_code: appliedCoupon?.code || null,
          shipping_inr: Math.max(0, Math.round(Number(shippingFee) || 0)),
          grand_total_inr: Math.max(0, Math.round(Number(grandTotal) || 0)),
          notes: notes || (paymentMethod === 'upi_direct' ? 'Direct UPI QR' : null),
          estimated_delivery: estimatedDelivery,
        };

        console.info('[Supabase public.orders insert payload]', row);

        const { data: inserted, error, status: httpStatus } = await supabase
          .from('orders')
          .insert(row)
          .select('id, order_number')
          .single();

        if (error) {
          const errDetails = {
            table: 'public.orders',
            code: error.code ?? null,
            message: error.message ?? 'Failed to save order in Supabase.',
            details: error.details ?? null,
            hint: error.hint ?? null,
            status: httpStatus ?? error.status ?? null,
            supabaseConfig: supabaseConfigStatus,
            payload: row,
          };
          console.error('[Supabase public.orders insert failed]', errDetails);
          const summary = [
            errDetails.message,
            errDetails.code ? `code=${errDetails.code}` : null,
            errDetails.status ? `status=${errDetails.status}` : null,
            errDetails.details,
            errDetails.hint,
          ]
            .filter(Boolean)
            .join(' | ');
          const err = new Error(summary);
          err.supabaseError = errDetails;
          throw err;
        }

        const itemRows = orderItems.map((item) => ({
          order_id: inserted.id,
          product_id: /^\d+$/.test(String(item.id ?? '')) ? Number(item.id) : null,
          variant_id: /^\d+$/.test(String(item.variantId ?? '')) ? Number(item.variantId) : null,
          sku: item.sku,
          product_name: item.name,
          fabric: item.fabric,
          length: item.length,
          image_url: item.image,
          unit_price_inr: item.price,
          quantity: item.quantity,
          line_total_inr: item.price * item.quantity,
        }));

        if (itemRows.length > 0) {
          console.info('[Supabase public.order_items insert payload]', itemRows);
          const { error: itemsError, status: itemsHttpStatus } = await supabase
            .from('order_items')
            .insert(itemRows);

          if (itemsError) {
            const errDetails = {
              table: 'public.order_items',
              code: itemsError.code ?? null,
              message: itemsError.message ?? 'Failed to save order items in Supabase.',
              details: itemsError.details ?? null,
              hint: itemsError.hint ?? null,
              status: itemsHttpStatus ?? itemsError.status ?? null,
              supabaseConfig: supabaseConfigStatus,
              payload: itemRows,
            };
            console.error('[Supabase public.order_items insert failed]', errDetails);
            const summary = [
              `Order #${inserted.order_number} created, but order_items insert failed: ${errDetails.message}`,
              errDetails.code ? `code=${errDetails.code}` : null,
              errDetails.status ? `status=${errDetails.status}` : null,
              errDetails.details,
              errDetails.hint,
            ]
              .filter(Boolean)
              .join(' | ');
            const err = new Error(summary);
            err.supabaseError = errDetails;
            throw err;
          }
        }

        const enrichedOrder = {
          ...row,
          ...inserted,
          shipping_address_json: normalizedAddress,
          items: orderItems,
        };

        if (isCod) {
          setOrders((prev) => [
            enrichedOrder,
            ...prev.filter((o) => o.order_number !== enrichedOrder.order_number),
          ]);
          clearCart();
          refreshProducts();
          showToast(`COD Order #${enrichedOrder.order_number} confirmed!`);
        }

        return { order: enrichedOrder, source: 'supabase' };
      }

      console.error('[Supabase Client Unavailable] Falling back to /api/orders/create', supabaseConfigStatus);

      const payload = {
        items: orderItems.map((item) => ({
          variantId: item.variantId || undefined,
          sku: item.sku || undefined,
          quantity: item.quantity,
        })),
        shippingAddress: normalizedAddress,
        paymentMethod,
        couponCode: appliedCoupon?.code || null,
        notes: notes || null,
      };

      const data = await apiFetch('/api/orders/create', {
        method: 'POST',
        body: payload,
      });

      if (paymentMethod === 'cod') {
        setOrders((prev) => [data.order, ...prev]);
        clearCart();
        refreshProducts();
        showToast(`COD Order #${data.order.order_number} confirmed!`);
      }
      return data;
    },
    [cart, user, subtotal, discount, shippingFee, grandTotal, appliedCoupon, clearCart, refreshProducts, showToast]
  );

  const finalizeOrderLocally = useCallback(
    async (orderObj, { skipSupabaseUpdate = false } = {}) => {
      let savedOrder = orderObj;

      if (!skipSupabaseUpdate && supabase && orderObj?.order_number) {
        const { data: updated, error } = await supabase
          .from('orders')
          .update({
            payment_status: 'paid',
            fulfillment_status: 'confirmed',
          })
          .eq('order_number', orderObj.order_number)
          .select()
          .single();

        if (error) {
          console.error('[Supabase orders update failed]', error);
        } else if (updated) {
          savedOrder = {
            ...orderObj,
            ...updated,
            items: orderObj.items || updated.items || [],
          };
        }
      }

      setOrders((prev) => [savedOrder, ...prev.filter((o) => o.order_number !== savedOrder.order_number)]);
      clearCart();
      refreshProducts();
      showToast(`Order #${savedOrder.order_number} confirmed!`);
    },
    [clearCart, refreshProducts, showToast]
  );

  const loginWithCredentials = useCallback(
    async (email, password) => {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setAuthToken(data.token);
      setUser(data.user);
      const ordData = await apiFetch('/api/orders/my').catch(() => ({ orders: [] }));
      if (Array.isArray(ordData?.orders)) setOrders(ordData.orders);
      showToast(`Welcome back, ${data.user.name}!`);
      setIsAuthOpen(false);
      return data.user;
    },
    [showToast]
  );

  const registerAccount = useCallback(
    async ({ name, email, phone, password }) => {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: { name, email, phone, password },
      });
      setAuthToken(data.token);
      setUser(data.user);
      showToast(`Account created! Welcome, ${data.user.name}!`);
      setIsAuthOpen(false);
      return data.user;
    },
    [showToast]
  );

  const logoutUser = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    showToast('Signed out gracefully', 'info');
  }, [showToast]);

  const value = {
    products,
    backendReady,
    refreshProducts,
    cart,
    wishlist,
    wishlistProducts,
    orders,
    user,
    appliedCoupon,
    cartCount,
    subtotal,
    discount,
    shippingFee,
    grandTotal,
    amountToFreeShipping,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    isCartOpen,
    setIsCartOpen,
    isWishlistOpen,
    setIsWishlistOpen,
    isAuthOpen,
    setIsAuthOpen,
    quickViewProduct,
    setQuickViewProduct,
    activePolicy,
    setActivePolicy,
    toasts,
    showToast,
    dismissToast,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    isWishlisted,
    applyCoupon,
    removeCoupon,
    placeServerOrder,
    finalizeOrderLocally,
    loginWithCredentials,
    registerAccount,
    logoutUser,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
