import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Plus, Minus, Trash2, Tag, Truck, ArrowRight, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from '../components/SafeImage';
import { formatINR } from '../data/products';

export default function CartPage() {
  const {
    cart,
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

  const [couponCode, setCouponCode] = useState('');
  const [couponFeedback, setCouponFeedback] = useState(null);
  const navigate = useNavigate();

  const handleCoupon = async (e) => {
    e.preventDefault();
    const res = await applyCoupon(couponCode);
    setCouponFeedback(res);
    if (res.ok) setCouponCode('');
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-[70vh] bg-ivory flex flex-col items-center justify-center px-4 text-center py-20">
        <div className="w-24 h-24 rounded-full bg-ivory-warm flex items-center justify-center mb-6 border border-ivory-deep">
          <ShoppingBag className="w-10 h-10 text-gold" />
        </div>
        <h1 className="font-serif text-3xl text-charcoal mb-2">Your shopping bag is empty</h1>
        <p className="text-sm text-charcoal-muted max-w-md mb-8">
          Explore authentic Pochampally Ikkat silk sarees, soft Telangana cottons, dress materials, and handloom cotton bedsheets.
        </p>
        <Link to="/shop" className="btn-primary px-8">
          Browse Collections <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const progress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  return (
    <div className="bg-ivory min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-1">
            Review Selection
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Shopping Cart</h1>
        </div>

        {/* Free shipping banner */}
        <div className="bg-gold-soft border border-gold/30 rounded-sm p-4 mb-8">
          <div className="flex items-center gap-2 text-sm text-charcoal mb-2">
            <Truck className="w-4 h-4 text-maroon shrink-0" />
            {amountToFreeShipping > 0 ? (
              <span>
                Add <strong className="text-maroon">{formatINR(amountToFreeShipping)}</strong> more to unlock{' '}
                <strong>Free Pan-India Insured Shipping</strong>.
              </span>
            ) : (
              <span className="text-maroon font-medium">
                You’ve unlocked Free Insured Shipping across India!
              </span>
            )}
          </div>
          <div className="w-full h-2 bg-white rounded-full overflow-hidden">
            <div
              className="h-full bg-maroon transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items list */}
          <div className="lg:col-span-8 bg-white border border-ivory-deep rounded-sm shadow-boutique divide-y divide-ivory-deep">
            {cart.map((item) => {
              const key = item.sku || item.id;
              return (
              <div key={key} className="p-4 sm:p-6 flex gap-4 sm:gap-5">
                <Link
                  to={`/product/${item.id}`}
                  className="w-24 h-28 sm:w-28 sm:h-32 rounded-sm overflow-hidden bg-ivory-warm border border-ivory-deep shrink-0"
                >
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        to={`/product/${item.id}`}
                        className="font-serif text-base sm:text-lg text-charcoal hover:text-maroon leading-snug"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(key)}
                        className="text-charcoal-light hover:text-maroon p-1 transition-colors shrink-0"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-charcoal-light mt-1">
                      SKU: {item.sku} · {item.fabric} · {item.color}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
                    <div className="inline-flex items-center border border-ivory-deep rounded-sm bg-ivory">
                      <button
                        type="button"
                        onClick={() => updateQuantity(key, -1)}
                        className="px-3 py-1.5 text-charcoal-muted hover:text-maroon"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3.5 text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(key, 1)}
                        className="px-3 py-1.5 text-charcoal-muted hover:text-maroon"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-semibold text-maroon">
                        {formatINR(item.price * item.quantity)}
                      </p>
                      <p className="text-[11px] text-charcoal-light">
                        {formatINR(item.price)} each
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              );
            })}
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-4 bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique sticky top-[132px] space-y-5">
            <h2 className="font-serif text-xl text-charcoal border-b border-ivory-deep pb-3">
              Order Summary
            </h2>

            {/* Promo Box */}
            {appliedCoupon ? (
              <div className="flex items-center justify-between p-3 rounded-sm bg-maroon-soft border border-maroon/20 text-xs">
                <span className="inline-flex items-center gap-1.5 text-maroon font-medium">
                  <Tag className="w-3.5 h-3.5" /> {appliedCoupon.code} (−{appliedCoupon.discountPercent}%)
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-maroon underline font-medium"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1.5">
                  Have a Promo Code?
                </label>
                <form onSubmit={handleCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Try SIRI10"
                    className="input-boutique py-2 text-xs uppercase tracking-wider"
                  />
                  <button type="submit" className="btn-outline py-2 px-4 text-xs shrink-0">
                    Apply
                  </button>
                </form>
                {couponFeedback && (
                  <p
                    className={`text-[11px] mt-1.5 ${
                      couponFeedback.ok ? 'text-green-700' : 'text-maroon'
                    }`}
                  >
                    {couponFeedback.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2.5 text-sm border-t border-ivory-deep pt-4">
              <div className="flex justify-between text-charcoal-muted">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Promo Discount</span>
                  <span>−{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-charcoal-muted">
                <span>Shipping</span>
                <span className={shippingFee === 0 ? 'text-green-700 font-medium' : ''}>
                  {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-semibold text-charcoal pt-3 border-t border-ivory-deep">
                <span>Grand Total</span>
                <span className="text-maroon">{formatINR(grandTotal)}</span>
              </div>
              <p className="text-[11px] text-charcoal-light">Inclusive of applicable GST</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="btn-primary w-full py-3.5"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-charcoal-light pt-1">
              <ShieldCheck className="w-4 h-4 text-gold-dark" />
              <span>Safe &amp; encrypted payments guaranteed</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
