import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Package,
  ShoppingBag,
  Tag,
  Mail,
  AlertTriangle,
  Plus,
  RefreshCw,
  Trash2,
  LogOut,
  CheckCircle2,
  IndianRupee,
  Lock,
} from 'lucide-react';
import LotusLogo from '../components/LotusLogo';
import { apiFetch } from '../lib/api';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/products';

const TABS = [
  { id: 'overview', label: 'Overview', icon: ShieldCheck },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products & Stock', icon: Package },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'emails', label: 'Email Outbox', icon: Mail },
];

const FULFILLMENT_OPTIONS = ['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function AdminDashboardPage() {
  const { user, loginWithCredentials, logoutUser, showToast, refreshProducts } = useStore();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(false);

  // Admin Login Gate state
  const [email, setEmail] = useState('admin@sirihandlooms.in');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // Admin Data
  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);

  // New Product form
  const [showNewProd, setShowNewProd] = useState(false);
  const [newProd, setNewProd] = useState({
    name: '',
    slug: '',
    category: 'pochampally-ikkat',
    categoryLabel: 'Pochampally Ikkat Saree',
    color: 'Maroon',
    colorHex: '#7A1C1C',
    origin: 'Bhoodan Pochampally, Telangana',
    description: 'Handwoven authentic Telangana handloom piece crafted on traditional wooden pit looms.',
    sku: '',
    fabric: 'Pure Mulberry Silk',
    length: '5.5m Saree + 0.8m Blouse Piece',
    priceInr: '8990',
    originalPriceInr: '10500',
    stockQty: '3',
  });

  // New Coupon form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'percent',
    discountValue: '10',
    minSubtotalInr: '0',
    usageLimit: '100',
  });

  const isAdmin = user?.role === 'admin';

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, pr, or, cp] = await Promise.all([
        apiFetch('/api/admin/overview'),
        apiFetch('/api/admin/products'),
        apiFetch('/api/admin/orders'),
        apiFetch('/api/admin/coupons'),
      ]);
      setOverview(ov);
      setProducts(pr.products || []);
      setOrders(or.orders || []);
      setCoupons(cp.coupons || []);
    } catch (err) {
      showToast(err.message || 'Failed to load admin data', 'info');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSigningIn(true);
    try {
      const logged = await loginWithCredentials(email, password);
      if (logged?.role !== 'admin') {
        setLoginError('This account does not have admin privileges.');
      }
    } catch (err) {
      setLoginError(err.message || 'Invalid admin credentials');
    } finally {
      setSigningIn(false);
    }
  };

  const handleStockUpdate = async (variantId, nextQty) => {
    if (nextQty < 0) return;
    try {
      await apiFetch(`/api/admin/variants/${variantId}`, {
        method: 'PATCH',
        body: { stockQty: nextQty },
      });
      showToast(`Stock updated to ${nextQty}`);
      await Promise.all([loadAll(), refreshProducts()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handlePriceUpdate = async (variantId, priceInr) => {
    const val = Number(priceInr);
    if (!Number.isInteger(val) || val <= 0) return;
    try {
      await apiFetch(`/api/admin/variants/${variantId}`, {
        method: 'PATCH',
        body: { priceInr: val },
      });
      showToast('Price updated');
      await Promise.all([loadAll(), refreshProducts()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/products', {
        method: 'POST',
        body: {
          slug: newProd.slug.trim().toLowerCase(),
          name: newProd.name.trim(),
          category: newProd.category,
          categoryLabel: newProd.categoryLabel,
          description: newProd.description.trim(),
          color: newProd.color.trim(),
          colorHex: newProd.colorHex,
          origin: newProd.origin.trim(),
          images: ['/images/cat-ikkat-maroon.jpg'],
          isNew: true,
          variant: {
            sku: newProd.sku.trim().toUpperCase(),
            fabric: newProd.fabric.trim(),
            length: newProd.length.trim(),
            priceInr: Number(newProd.priceInr),
            originalPriceInr: Number(newProd.originalPriceInr),
            stockQty: Number(newProd.stockQty),
          },
        },
      });
      showToast('New handloom product added to PostgreSQL!');
      setShowNewProd(false);
      setNewProd({ ...newProd, name: '', slug: '', sku: '' });
      await Promise.all([loadAll(), refreshProducts()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Delete "${name}" and all its variants from PostgreSQL?`)) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      showToast(`Deleted "${name}"`);
      await Promise.all([loadAll(), refreshProducts()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/coupons', {
        method: 'POST',
        body: {
          code: newCoupon.code.trim().toUpperCase(),
          description: newCoupon.description.trim(),
          discountType: newCoupon.discountType,
          discountValue: Number(newCoupon.discountValue),
          minSubtotalInr: Number(newCoupon.minSubtotalInr || 0),
          usageLimit: newCoupon.usageLimit ? Number(newCoupon.usageLimit) : null,
          isActive: true,
        },
      });
      showToast(`Coupon ${newCoupon.code.toUpperCase()} created`);
      setNewCoupon({
        code: '',
        description: '',
        discountType: 'percent',
        discountValue: '10',
        minSubtotalInr: '0',
        usageLimit: '100',
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleToggleCoupon = async (coupon) => {
    try {
      await apiFetch(`/api/admin/coupons/${coupon.id}`, {
        method: 'PATCH',
        body: { isActive: !coupon.is_active },
      });
      showToast(`${coupon.code} ${coupon.is_active ? 'deactivated' : 'activated'}`);
      loadAll();
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleOrderStatus = async (orderId, fulfillmentStatus) => {
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { fulfillmentStatus },
      });
      showToast(
        fulfillmentStatus === 'cancelled'
          ? 'Order cancelled & inventory atomically restocked!'
          : `Order status updated to "${fulfillmentStatus}"`
      );
      await Promise.all([loadAll(), refreshProducts()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-[75vh] bg-ivory flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-gold/40 rounded-sm shadow-boutique-hover p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <LotusLogo className="w-12 h-12 mb-3" />
            <h1 className="font-serif text-2xl text-maroon">Admin Studio Portal</h1>
            <p className="text-xs text-charcoal-muted mt-1">
              Sign in with your Siri Handlooms administrator account to manage inventory, coupons, and orders.
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-sm bg-maroon-soft border border-maroon/30 text-xs text-maroon">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-charcoal mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-boutique"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-charcoal mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="input-boutique"
              />
            </div>
            <button type="submit" disabled={signingIn} className="btn-primary w-full">
              <Lock className="w-4 h-4" /> {signingIn ? 'Verifying...' : 'Sign In to Admin'}
            </button>
          </form>

          <p className="text-[11px] text-charcoal-light text-center mt-5 bg-ivory rounded-sm p-2.5 border border-ivory-deep">
            Local Dev Admin: <code>admin@sirihandlooms.in</code> / <code>SiriAdmin@2026</code>
          </p>
        </div>
      </div>
    );
  }

  const stats = overview?.stats || {};

  return (
    <div className="min-h-screen bg-ivory">
      {/* Header */}
      <div className="bg-maroon text-ivory border-b-2 border-gold/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LotusLogo className="w-10 h-10" darkBg />
            <div>
              <h1 className="font-serif text-2xl leading-tight">Siri Handlooms Admin</h1>
              <p className="text-xs text-gold-light">
                PostgreSQL Inventory · Atomic Checkout · Order Fulfillment
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="px-3.5 py-2 rounded-sm border border-gold/50 text-gold-light hover:bg-gold/15 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={logoutUser}
              className="px-3.5 py-2 rounded-sm bg-white/10 hover:bg-white/20 text-ivory text-xs font-medium inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto no-scrollbar">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-3 text-xs font-medium uppercase tracking-wider inline-flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${
                tab === id
                  ? 'border-gold text-gold-light bg-white/5'
                  : 'border-transparent text-ivory/75 hover:text-ivory'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Total Revenue', value: formatINR(stats.revenue_inr || 0), icon: IndianRupee },
                { label: 'Total Orders', value: stats.total_orders || 0, icon: ShoppingBag },
                { label: 'Paid (Razorpay)', value: stats.paid_orders || 0, icon: CheckCircle2 },
                { label: 'Pending Dispatch', value: stats.pending_fulfillment || 0, icon: Package },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="bg-white border border-ivory-deep rounded-sm p-5 shadow-boutique">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs uppercase tracking-wider text-charcoal-light font-medium">{label}</span>
                    <Icon className="w-4 h-4 text-gold-dark" />
                  </div>
                  <p className="font-serif text-3xl text-maroon">{value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique">
              <h2 className="font-serif text-lg text-charcoal flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Low-Stock Handloom Alerts (≤ 3 units)
              </h2>
              {overview?.lowStock?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-[11px] uppercase tracking-wider text-charcoal-light border-b border-ivory-deep">
                      <tr>
                        <th className="py-2 pr-4">SKU</th>
                        <th className="py-2 pr-4">Product</th>
                        <th className="py-2 pr-4">Fabric</th>
                        <th className="py-2 pr-4">Price</th>
                        <th className="py-2">Stock Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ivory-warm">
                      {overview.lowStock.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2.5 pr-4 font-mono text-xs text-maroon">{v.sku}</td>
                          <td className="py-2.5 pr-4 font-medium">{v.product_name}</td>
                          <td className="py-2.5 pr-4 text-charcoal-muted">{v.fabric}</td>
                          <td className="py-2.5 pr-4">{formatINR(v.price_inr)}</td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-sm text-xs font-semibold ${
                                v.stock_qty === 0
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {v.stock_qty} left
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-charcoal-muted">All variants are comfortably stocked.</p>
              )}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="bg-white border border-ivory-deep rounded-sm shadow-boutique overflow-hidden">
            <div className="px-6 py-4 border-b border-ivory-deep">
              <h2 className="font-serif text-xl text-charcoal">Customer Orders ({orders.length})</h2>
            </div>
            {orders.length === 0 ? (
              <p className="p-8 text-center text-sm text-charcoal-muted">
                No orders yet — place a test Razorpay or COD checkout order to see it live here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead className="text-[11px] uppercase tracking-wider text-charcoal-light bg-ivory-warm border-b border-ivory-deep">
                    <tr>
                      <th className="px-4 py-3">Order #</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Method / Payment</th>
                      <th className="px-4 py-3">Items</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Fulfillment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-warm">
                    {orders.map((o) => (
                      <tr key={o.id} className="align-top">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-maroon">#{o.order_number}</p>
                          <p className="text-[10px] text-charcoal-light">
                            {new Date(o.created_at).toLocaleString('en-IN')}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-charcoal">{o.customer_name}</p>
                          <p className="text-xs text-charcoal-light">{o.customer_phone}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="uppercase text-[10px] font-semibold px-2 py-0.5 rounded-sm bg-gold-soft text-gold-dark mr-1">
                            {o.payment_method}
                          </span>
                          <span
                            className={`uppercase text-[10px] font-semibold px-2 py-0.5 rounded-sm ${
                              o.payment_status === 'paid'
                                ? 'bg-green-100 text-green-800'
                                : o.payment_status === 'failed'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {o.payment_status}
                          </span>
                          {o.inventory_deducted && (
                            <p className="text-[10px] text-green-700 mt-1">Stock deducted ✓</p>
                          )}
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          {(o.items || []).map((li) => (
                            <p key={li.id} className="text-xs text-charcoal-muted truncate">
                              {li.quantity}× {li.sku} ({li.product_name})
                            </p>
                          ))}
                        </td>
                        <td className="px-4 py-3 font-semibold text-maroon">
                          {formatINR(o.grand_total_inr)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={o.fulfillment_status}
                            onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                            className="input-boutique py-1.5 px-2.5 text-xs bg-white w-36"
                          >
                            {FULFILLMENT_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st.toUpperCase()}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS & VARIANTS TAB */}
        {tab === 'products' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl text-charcoal">
                Catalog &amp; Variant Stock ({products.length} products)
              </h2>
              <button
                type="button"
                onClick={() => setShowNewProd((v) => !v)}
                className="btn-primary py-2 px-4 text-xs"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
            </div>

            {showNewProd && (
              <form
                onSubmit={handleCreateProduct}
                className="bg-white border border-gold/40 rounded-sm p-6 shadow-boutique grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                <input
                  required
                  placeholder="Product Name"
                  value={newProd.name}
                  onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                  className="input-boutique sm:col-span-2"
                />
                <input
                  required
                  placeholder="Slug (e.g. sh-ikkat-099)"
                  value={newProd.slug}
                  onChange={(e) => setNewProd({ ...newProd, slug: e.target.value })}
                  className="input-boutique"
                />
                <select
                  value={newProd.category}
                  onChange={(e) =>
                    setNewProd({
                      ...newProd,
                      category: e.target.value,
                      categoryLabel: e.target.options[e.target.selectedIndex].text,
                    })
                  }
                  className="input-boutique bg-white"
                >
                  <option value="pochampally-ikkat">Pochampally Ikkat Saree</option>
                  <option value="cotton-sarees">Cotton Saree</option>
                  <option value="sico-dress-materials">Sico Dress Material</option>
                  <option value="raw-silk-dress-materials">Raw Silk Dress Material</option>
                  <option value="handloom-bedsheets">Handloom Bedsheet</option>
                </select>
                <input
                  required
                  placeholder="SKU (e.g. SH-IK-901)"
                  value={newProd.sku}
                  onChange={(e) => setNewProd({ ...newProd, sku: e.target.value })}
                  className="input-boutique"
                />
                <input
                  required
                  placeholder="Color"
                  value={newProd.color}
                  onChange={(e) => setNewProd({ ...newProd, color: e.target.value })}
                  className="input-boutique"
                />
                <input
                  required
                  type="number"
                  placeholder="Price ₹"
                  value={newProd.priceInr}
                  onChange={(e) => setNewProd({ ...newProd, priceInr: e.target.value })}
                  className="input-boutique"
                />
                <input
                  required
                  type="number"
                  placeholder="MRP ₹"
                  value={newProd.originalPriceInr}
                  onChange={(e) => setNewProd({ ...newProd, originalPriceInr: e.target.value })}
                  className="input-boutique"
                />
                <input
                  required
                  type="number"
                  min="0"
                  placeholder="Stock Qty"
                  value={newProd.stockQty}
                  onChange={(e) => setNewProd({ ...newProd, stockQty: e.target.value })}
                  className="input-boutique"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Description"
                  value={newProd.description}
                  onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                  className="input-boutique sm:col-span-3"
                />
                <div className="sm:col-span-3 flex gap-2 justify-end">
                  <button type="button" onClick={() => setShowNewProd(false)} className="btn-outline py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary py-2 px-5 text-xs">
                    Save to PostgreSQL
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {products.map((p) => (
                <div key={p.id} className="bg-white border border-ivory-deep rounded-sm p-5 shadow-boutique">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <h3 className="font-serif text-lg text-charcoal">{p.name}</h3>
                      <p className="text-xs text-charcoal-light">
                        {p.category_label} · slug: <code>{p.slug}</code> · {p.color}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      className="text-xs text-charcoal-light hover:text-maroon inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="text-[10px] uppercase tracking-wider text-charcoal-light border-b border-ivory-deep">
                        <tr>
                          <th className="py-1.5 pr-3">SKU</th>
                          <th className="py-1.5 pr-3">Fabric</th>
                          <th className="py-1.5 pr-3">Length</th>
                          <th className="py-1.5 pr-3">Price (₹)</th>
                          <th className="py-1.5">Stock Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ivory-warm">
                        {p.variants.map((v) => (
                          <tr key={v.id}>
                            <td className="py-2 pr-3 font-mono text-maroon">{v.sku}</td>
                            <td className="py-2 pr-3">{v.fabric}</td>
                            <td className="py-2 pr-3 text-charcoal-muted">{v.length}</td>
                            <td className="py-2 pr-3">
                              <input
                                type="number"
                                defaultValue={v.price_inr}
                                onBlur={(e) => {
                                  if (Number(e.target.value) !== v.price_inr) {
                                    handlePriceUpdate(v.id, e.target.value);
                                  }
                                }}
                                className="w-24 border border-ivory-deep rounded-sm px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="py-2">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStockUpdate(v.id, v.stock_qty - 1)}
                                  className="w-6 h-6 rounded-sm border border-ivory-deep hover:border-maroon"
                                >
                                  −
                                </button>
                                <span
                                  className={`min-w-[28px] text-center font-semibold ${
                                    v.stock_qty <= 2 ? 'text-amber-700' : 'text-charcoal'
                                  }`}
                                >
                                  {v.stock_qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleStockUpdate(v.id, v.stock_qty + 1)}
                                  className="w-6 h-6 rounded-sm border border-ivory-deep hover:border-maroon"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COUPONS TAB */}
        {tab === 'coupons' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateCoupon}
              className="bg-white border border-ivory-deep rounded-sm p-5 shadow-boutique grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] font-medium mb-1">Code</label>
                <input
                  required
                  placeholder="FESTIVE20"
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                  className="input-boutique py-2 text-xs uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium mb-1">Description</label>
                <input
                  required
                  placeholder="20% Festive Handloom Discount"
                  value={newCoupon.description}
                  onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                  className="input-boutique py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Type</label>
                <select
                  value={newCoupon.discountType}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                  className="input-boutique py-2 text-xs bg-white"
                >
                  <option value="percent">% Off</option>
                  <option value="flat">Flat ₹</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1">Value</label>
                <input
                  required
                  type="number"
                  value={newCoupon.discountValue}
                  onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
                  className="input-boutique py-2 text-xs"
                />
              </div>
              <button type="submit" className="btn-primary py-2 px-4 text-xs">
                <Plus className="w-4 h-4" /> Create
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {coupons.map((c) => (
                <div key={c.id} className="bg-white border border-ivory-deep rounded-sm p-5 shadow-boutique">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono font-bold text-maroon text-base">{c.code}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c)}
                      className={`text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-sm ${
                        c.is_active ? 'bg-green-100 text-green-800' : 'bg-ivory-warm text-charcoal-light'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                  <p className="text-xs text-charcoal-muted mb-3">{c.description}</p>
                  <div className="text-xs space-y-1 text-charcoal-light border-t border-ivory-warm pt-2.5">
                    <p>
                      Offer:{' '}
                      <strong className="text-charcoal">
                        {c.discount_type === 'percent' ? `${c.discount_value}% off` : formatINR(c.discount_value)}
                      </strong>
                    </p>
                    <p>Min Subtotal: {formatINR(c.min_subtotal_inr)}</p>
                    <p>
                      Used: {c.used_count} / {c.usage_limit ?? '∞'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EMAIL OUTBOX TAB */}
        {tab === 'emails' && (
          <div className="bg-white border border-ivory-deep rounded-sm shadow-boutique divide-y divide-ivory-deep">
            <div className="px-6 py-4">
              <h2 className="font-serif text-xl text-charcoal">Order Confirmation Emails Log</h2>
              <p className="text-xs text-charcoal-muted">
                Every order confirmation email sent via SMTP or captured locally in dev mode is audited here.
              </p>
            </div>
            {(overview?.recentEmails || []).length === 0 ? (
              <p className="p-8 text-center text-sm text-charcoal-muted">
                No confirmation emails triggered yet.
              </p>
            ) : (
              overview.recentEmails.map((em) => (
                <details key={em.id} className="px-6 py-4 group">
                  <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-charcoal">{em.subject}</span>
                    <span className="text-xs text-charcoal-light">
                      To: {em.recipient} ·{' '}
                      <span className="uppercase text-[10px] font-semibold px-2 py-0.5 rounded-sm bg-gold-soft text-gold-dark">
                        {em.status}
                      </span>
                    </span>
                  </summary>
                  <pre className="mt-3 p-4 rounded-sm bg-ivory text-xs text-charcoal-muted whitespace-pre-wrap font-sans border border-ivory-deep">
                    {em.body_text}
                  </pre>
                </details>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
