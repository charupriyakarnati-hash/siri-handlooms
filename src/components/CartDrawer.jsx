import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, Tag, Truck, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from './SafeImage';
import { formatINR } from '../data/products';

export default function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    subtotal,
    discount,
    shippingFee,
    grandTotal,
    amountToFreeShipping,
    freeShippingThreshold,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState(null);
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const progress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    setCouponMsg(res);
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="fixed inset-0 z-[85] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-charcoal/50 backdrop-blur-[2px] animate-fade-in"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Drawer */}
      <aside className="relative w-full max-w-md bg-ivory h-full shadow-2xl flex flex-col animate-slide-in-right border-l border-gold/30">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-ivory-deep flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-maroon" />
            <h2 className="font-serif text-lg text-charcoal">
              Your Shopping Bag
              <span className="text-sm font-sans text-charcoal-light ml-1.5">
                ({cart.reduce((s, i) => s + i.quantity, 0)})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 rounded-full text-charcoal-muted hover:text-maroon hover:bg-ivory-warm transition-colors"
            aria-label="Close cart drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.length > 0 && (
          <div className="px-5 py-3 bg-gold-soft border-b border-gold/25">
            <div className="flex items-center gap-2 text-xs text-charcoal mb-1.5">
              <Truck className="w-4 h-4 text-maroon shrink-0" />
              {amountToFreeShipping > 0 ? (
                <span>
                  Add <strong className="text-maroon">{formatINR(amountToFreeShipping)}</strong> more for{' '}
                  <strong>Free Pan-India Shipping</strong>
                </span>
              ) : (
                <span className="text-maroon font-medium">
                  Congratulations! You’ve unlocked Free Insured Shipping.
                </span>
              )}
            </div>
            <div className="w-full h-1.5 bg-white rounded-full overflow-hidden">
              <div
                className="h-full bg-maroon transition-all duration-500 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-ivory-warm flex items-center justify-center mb-4">
              <ShoppingBag className="w-9 h-9 text-gold" />
            </div>
            <h3 className="font-serif text-xl text-charcoal mb-2">Your bag is empty</h3>
            <p className="text-sm text-charcoal-muted mb-6 max-w-xs">
              Explore our curated Pochampally Ikkat sarees, cotton drapes, dress materials, and handloom bedsheets.
            </p>
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/shop');
              }}
              className="btn-primary"
            >
              Explore Collection
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-ivory-deep">
              {cart.map((item) => {
                const key = item.sku || item.id;
                return (
                <div key={key} className="py-4 flex gap-3.5 first:pt-0">
                  <Link
                    to={`/product/${item.id}`}
                    onClick={() => setIsCartOpen(false)}
                    className="w-20 h-24 rounded-sm overflow-hidden bg-ivory-warm shrink-0 border border-ivory-deep"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.id}`}
                          onClick={() => setIsCartOpen(false)}
                          className="font-serif text-sm font-medium text-charcoal hover:text-maroon line-clamp-2 leading-snug"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(key)}
                          aria-label={`Remove ${item.name}`}
                          className="text-charcoal-light hover:text-maroon p-0.5 shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-[11px] text-charcoal-light mt-0.5">
                        {item.sku} · {item.fabric}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-ivory-deep rounded-sm bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(key, -1)}
                          aria-label="Decrease quantity"
                          className="px-2 py-1 text-charcoal-muted hover:text-maroon transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-charcoal">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(key, 1)}
                          aria-label="Increase quantity"
                          className="px-2 py-1 text-charcoal-muted hover:text-maroon transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-maroon">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>

            {/* Footer Totals & Promo */}
            <div className="bg-white border-t border-ivory-deep px-5 py-4 space-y-3.5">
              {/* Promo Code */}
              {appliedCoupon ? (
                <div className="flex items-center justify-between px-3 py-2 rounded-sm bg-maroon-soft border border-maroon/20 text-xs">
                  <div className="flex items-center gap-2 text-maroon font-medium">
                    <Tag className="w-3.5 h-3.5" />
                    <span>
                      <strong>{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% off)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-maroon/70 hover:text-maroon font-medium underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (try SIRI10)"
                      className="input-boutique py-2 text-xs uppercase tracking-wider"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-sm border border-maroon text-maroon hover:bg-maroon hover:text-ivory text-xs font-medium tracking-wide transition-colors shrink-0"
                    >
                      Apply
                    </button>
                  </form>
                  {couponMsg && (
                    <p
                      className={`text-[11px] mt-1 ${
                        couponMsg.ok ? 'text-green-700' : 'text-maroon'
                      }`}
                    >
                      {couponMsg.message}
                    </p>
                  )}
                </div>
              )}

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-charcoal-muted">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span>−{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-charcoal-muted">
                  <span>Shipping</span>
                  <span className={shippingFee === 0 ? 'text-green-700 font-medium' : ''}>
                    {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold text-charcoal pt-2 border-t border-ivory-deep">
                  <span>Total (incl. GST)</span>
                  <span className="text-maroon">{formatINR(grandTotal)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/checkout');
                  }}
                  className="btn-primary w-full"
                >
                  Proceed to Checkout <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/cart');
                  }}
                  className="w-full py-2 text-xs font-medium text-charcoal-muted hover:text-maroon transition-colors"
                >
                  View Full Cart Page
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
