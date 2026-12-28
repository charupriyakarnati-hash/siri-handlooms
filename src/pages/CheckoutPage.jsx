import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  QrCode,
  Banknote,
  Lock,
  ShieldCheck,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from '../components/SafeImage';
import { formatINR } from '../data/products';

const UPI_ID = '9581747958-2@ybl';
const PAYEE_NAME = 'Siri Handlooms';
const WHATSAPP_NUMBER = '919581747958'; // Replace with 91 + your 10-digit WhatsApp order number
const DELIVERY_CHARGE = 100;

const INDIAN_STATES = [
  'Telangana',
  'Andhra Pradesh',
  'Karnataka',
  'Tamil Nadu',
  'Maharashtra',
  'Kerala',
  'Delhi',
  'Gujarat',
  'West Bengal',
  'Rajasthan',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Odisha',
  'Punjab',
  'Other',
];

export default function CheckoutPage() {
  const {
    cart,
    user,
    subtotal,
    discount,
    shippingFee,
    appliedCoupon,
    placeServerOrder,
    finalizeOrderLocally,
    showToast,
  } = useStore();

  const navigate = useNavigate();

  const deliveryFee = subtotal > 0 ? Math.max(shippingFee ?? 0, DELIVERY_CHARGE) : 0;
  const finalGrandTotal = Math.max(0, subtotal - discount + deliveryFee);

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone?.replace(/\D/g, '').slice(-10) || '',
    email: user?.email || '',
    pincode: '',
    address: '',
    city: '',
    state: 'Telangana',
  });

  const [paymentMethod, setPaymentMethod] = useState('upi_direct');
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedError, setCopiedError] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (cart.length === 0) {
    return (
      <div className="min-h-[65vh] bg-ivory flex flex-col items-center justify-center px-4 text-center py-20">
        <h1 className="font-serif text-3xl text-charcoal mb-3">No items to checkout</h1>
        <p className="text-sm text-charcoal-muted mb-6">
          Your shopping bag is currently empty. Add your favorite handloom pieces first.
        </p>
        <Link to="/shop" className="btn-primary">
          Explore Collection
        </Link>
      </div>
    );
  }

  const upiIntentUrl = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${Number(finalGrandTotal)}&cu=INR`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiIntentUrl)}`;

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopiedUpi(true);
      showToast('UPI ID copied');
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      showToast(`UPI ID: ${UPI_ID}`, 'info');
    }
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
    if (serverError) setServerError(null);
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, '').slice(-10))) {
      e.phone = 'Enter a valid 10-digit Indian mobile number';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = 'Enter a valid email address';
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      e.pincode = 'Enter a valid 6-digit pincode';
    }
    if (form.address.trim().length < 6) {
      e.address = 'Please enter complete house/street address';
    }
    if (!form.city.trim()) e.city = 'City is required';
    if (paymentMethod === 'upi_direct' && !/^\d{12}$/.test(utrNumber.trim())) {
      e.utr = 'Enter the 12-digit UPI UTR / Reference number after paying';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildWhatsAppMessage = (orderIdLabel, isCod, paymentRef, normalizedAddr) => {
    const itemsText = cart
      .map(
        (item) =>
          `- ${item.name} (${item.sku || item.id}) x ${item.quantity} = ${formatINR(item.price * item.quantity)}`
      )
      .join('\n');

    const message = [
      `*New Order - ${PAYEE_NAME}*`,
      `Order ID: ${orderIdLabel}`,
      `Payment: ${isCod ? 'Cash on Delivery (COD)' : `Direct UPI (${paymentRef})`}`,
      '',
      `*Customer:* ${normalizedAddr.fullName}`,
      `*Phone:* ${normalizedAddr.phone}`,
      `*Email:* ${normalizedAddr.email}`,
      `*Address:* ${normalizedAddr.addressLine}, ${normalizedAddr.city}, ${normalizedAddr.state} - ${normalizedAddr.pincode}`,
      '',
      '*Items:*',
      itemsText,
      '',
      `Subtotal: ${formatINR(subtotal)}`,
      discount > 0 ? `Discount (${appliedCoupon?.code}): -${formatINR(discount)}` : null,
      `Delivery Charges: ${formatINR(deliveryFee)}`,
      `*Grand Total: ${formatINR(finalGrandTotal)}*`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  };

  const copyErrorDetails = async () => {
    if (!serverError?.debugText) return;
    try {
      await navigator.clipboard.writeText(serverError.debugText);
      setCopiedError(true);
      showToast('Error details copied');
      setTimeout(() => setCopiedError(false), 2000);
    } catch {
      showToast('Could not copy error details', 'info');
    }
  };

  const handlePlaceOrder = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!validate()) {
      showToast('Please review the highlighted details.', 'info');
      return;
    }
    setSubmitting(true);
    setServerError(null);
    setCopiedError(false);

    const isCod = paymentMethod === 'cod';
    const paymentRef = isCod ? 'COD' : `UTR ${utrNumber.trim()}`;
    const fallbackAddr = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      addressLine: form.address.trim(),
      city: form.city.trim(),
      state: form.state,
      pincode: form.pincode.trim(),
    };

    try {
      const result = await placeServerOrder({
        shippingAddress: form,
        paymentMethod,
        paymentRef,
        notes: isCod ? 'Cash on Delivery' : `Direct UPI (${paymentRef})`,
      });

      const savedOrder = result?.order;
      if (!savedOrder?.order_number) {
        throw new Error('Order could not be confirmed by the server.');
      }

      const normalizedAddress = savedOrder.shipping_address_json || fallbackAddr;

      const confirmedOrder = {
        ...savedOrder,
        shipping_address_json: normalizedAddress,
        items: savedOrder.items?.length ? savedOrder.items : cart,
        razorpay_payment_id: savedOrder.razorpay_payment_id || paymentRef,
      };

      const whatsappUrl = buildWhatsAppMessage(
        confirmedOrder.order_number,
        isCod,
        paymentRef,
        normalizedAddress
      );
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

      await finalizeOrderLocally(confirmedOrder, { skipSupabaseUpdate: true });
      showToast('Order saved & opened in WhatsApp. Please tap Send to confirm.');
      navigate(`/order-confirmation/${confirmedOrder.order_number}`, {
        state: { order: confirmedOrder },
      });
    } catch (err) {
      console.error('[Checkout Order Failed]', err);
      const errorMsg = err?.message || 'Unable to save order. Please try again.';
      const debugPayload = err?.supabaseError || {
        message: errorMsg,
        name: err?.name || 'Error',
        status: err?.status || null,
      };
      setServerError({
        message: errorMsg,
        debugText: JSON.stringify(debugPayload, null, 2),
        whatsappUrl: buildWhatsAppMessage('UNSAVED-DRAFT', isCod, paymentRef, fallbackAddr),
      });
      showToast(errorMsg, 'info');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-ivory min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Link
              to="/cart"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-maroon hover:text-gold-dark mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Cart
            </Link>
            <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">Checkout</h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-charcoal-muted bg-white border border-ivory-deep rounded-sm px-3.5 py-2">
            <ShieldCheck className="w-4 h-4 text-gold-dark" />
            <span>0% Gateway Fees · Direct UPI &amp; COD</span>
          </div>
        </div>

        {serverError && (
          <div className="mb-6 p-4 rounded-sm bg-maroon-soft border border-maroon/40 text-sm text-maroon space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="font-medium">Order Could Not Be Saved to Database</p>
                <p className="text-xs mt-0.5 break-words">{serverError.message}</p>
              </div>
            </div>

            {serverError.debugText && (
              <pre className="text-[11px] font-mono bg-white/80 border border-maroon/20 rounded-sm p-2.5 overflow-x-auto max-h-40 text-charcoal">
                {serverError.debugText}
              </pre>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting}
                className="btn-primary text-xs py-2 px-3.5"
              >
                {submitting ? 'Retrying...' : 'Retry Saving Order'}
              </button>
              <button
                type="button"
                onClick={copyErrorDetails}
                className="btn-outline text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
              >
                {copiedError ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedError ? 'Copied Error' : 'Copy Error Details'}
              </button>
              {serverError.whatsappUrl && (
                <a
                  href={serverError.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium underline text-maroon hover:text-gold-dark ml-auto"
                >
                  Send WhatsApp Message Manually
                </a>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique">
              <h2 className="font-serif text-xl text-maroon mb-5 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-maroon text-ivory font-sans text-xs font-semibold flex items-center justify-center">
                  1
                </span>
                Customer &amp; Shipping Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="e.g., Padma Lakshmi Reddy"
                    className={`input-boutique ${errors.fullName ? 'border-maroon' : ''}`}
                  />
                  {errors.fullName && <p className="text-[11px] text-maroon mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="9848012345"
                    className={`input-boutique ${errors.phone ? 'border-maroon' : ''}`}
                  />
                  {errors.phone && <p className="text-[11px] text-maroon mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1">Email Address *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="you@example.com"
                    className={`input-boutique ${errors.email ? 'border-maroon' : ''}`}
                  />
                  {errors.email && <p className="text-[11px] text-maroon mt-1">{errors.email}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal mb-1">
                    Street Address / Flat / Landmark *
                  </label>
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="House No., Street, Colony, Landmark"
                    className={`input-boutique ${errors.address ? 'border-maroon' : ''}`}
                  />
                  {errors.address && <p className="text-[11px] text-maroon mt-1">{errors.address}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1">Pincode *</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, ''))}
                    placeholder="500034"
                    className={`input-boutique ${errors.pincode ? 'border-maroon' : ''}`}
                  />
                  {errors.pincode && <p className="text-[11px] text-maroon mt-1">{errors.pincode}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1">City *</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="Hyderabad"
                    className={`input-boutique ${errors.city ? 'border-maroon' : ''}`}
                  />
                  {errors.city && <p className="text-[11px] text-maroon mt-1">{errors.city}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-charcoal mb-1">State *</label>
                  <select
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    className="input-boutique bg-white"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique">
              <h2 className="font-serif text-xl text-maroon mb-5 flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-maroon text-ivory font-sans text-xs font-semibold flex items-center justify-center">
                  2
                </span>
                Payment Method (Zero Fees)
              </h2>

              <div className="space-y-3">
                {[
                  { id: 'upi_direct', label: 'Direct UPI QR / App (GPay, PhonePe, Paytm)', icon: QrCode, badge: '0% Fee' },
                  { id: 'cod', label: 'Cash on Delivery (COD)', icon: Banknote },
                ].map(({ id, label, icon: Icon, badge }) => (
                  <label
                    key={id}
                    className={`flex items-center gap-3 border rounded-sm p-4 cursor-pointer transition-colors ${
                      paymentMethod === id ? 'border-maroon bg-maroon-soft/40' : 'border-ivory-deep hover:border-gold'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === id}
                      onChange={() => setPaymentMethod(id)}
                      className="accent-maroon"
                    />
                    <Icon className="w-4 h-4 text-maroon shrink-0" />
                    <span className="text-sm font-medium text-charcoal">{label}</span>
                    {badge && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-sm">
                        {badge}
                      </span>
                    )}
                  </label>
                ))}
              </div>

              {paymentMethod === 'upi_direct' && (
                <div className="mt-5 p-5 rounded-sm bg-ivory border border-gold/40 space-y-4">
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <img
                      src={qrImageUrl}
                      alt={`UPI QR for ${UPI_ID}`}
                      className="w-44 h-44 rounded-sm border border-ivory-deep bg-white p-2 shrink-0"
                    />
                    <div className="space-y-2.5 text-sm flex-1 w-full">
                      <p className="font-serif text-lg text-maroon">
                        Scan &amp; Pay {formatINR(finalGrandTotal)}
                      </p>
                      <p className="text-xs text-charcoal-muted leading-relaxed">
                        Open Google Pay, PhonePe, Paytm, or BHIM, scan the QR (or tap the UPI app link on mobile), and pay the exact amount.
                      </p>
                      <div className="flex items-center justify-between gap-2 bg-white border border-ivory-deep rounded-sm px-3 py-2">
                        <span className="font-mono text-xs text-charcoal truncate">{UPI_ID}</span>
                        <button
                          type="button"
                          onClick={copyUpi}
                          className="text-xs text-maroon font-medium inline-flex items-center gap-1 shrink-0"
                        >
                          {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedUpi ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <a
                        href={upiIntentUrl}
                        className="inline-block text-xs font-medium text-maroon underline"
                      >
                        Open in UPI App (Mobile)
                      </a>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-charcoal mb-1">
                      12-Digit UPI UTR / Reference Number *
                    </label>
                    <input
                      type="text"
                      maxLength={12}
                      value={utrNumber}
                      onChange={(e) => {
                        setUtrNumber(e.target.value.replace(/\D/g, ''));
                        if (errors.utr) setErrors((prev) => ({ ...prev, utr: '' }));
                      }}
                      placeholder="e.g., 635912345678"
                      className={`input-boutique font-mono ${errors.utr ? 'border-maroon' : ''}`}
                    />
                    {errors.utr ? (
                      <p className="text-[11px] text-maroon mt-1">{errors.utr}</p>
                    ) : (
                      <p className="text-[11px] text-charcoal-light mt-1">
                        Order details are sent to WhatsApp for verification after you tap Send.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-5 bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique sticky top-[132px]">
            <h2 className="font-serif text-xl text-charcoal border-b border-ivory-deep pb-3 mb-4">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>

            <div className="max-h-72 overflow-y-auto divide-y divide-ivory-warm mb-4 pr-1">
              {cart.map((item) => (
                <div key={item.sku || item.id} className="py-3 flex gap-3 items-center">
                  <div className="w-14 h-16 rounded-sm overflow-hidden bg-ivory-warm border border-ivory-deep shrink-0">
                    <SafeImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-sm text-charcoal truncate">{item.name}</p>
                    <p className="text-[11px] text-charcoal-light">
                      {item.sku} · Qty: {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-maroon shrink-0">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm border-t border-ivory-deep pt-4 mb-6">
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
                <span>Delivery Charges</span>
                <span>{formatINR(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold text-charcoal pt-3 border-t border-ivory-deep">
                <span>Grand Total</span>
                <span className="text-maroon">{formatINR(finalGrandTotal)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 text-sm">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Preparing WhatsApp Order...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  {paymentMethod === 'cod'
                    ? `Place COD Order via WhatsApp — ${formatINR(finalGrandTotal)}`
                    : `Confirm UPI Order via WhatsApp — ${formatINR(finalGrandTotal)}`}
                </>
              )}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
