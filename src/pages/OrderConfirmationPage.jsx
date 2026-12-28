import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { CheckCircle2, Package, Calendar, MapPin, ArrowRight, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import SafeImage from '../components/SafeImage';
import { formatINR, buildWhatsAppUrl } from '../data/products';

const OWNER_WHATSAPP = '919581747958';

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const { orders } = useStore();

  const localMatch =
    location.state?.order ||
    orders.find((o) => (o.order_number || o.id) === orderId);

  const [order, setOrder] = useState(localMatch || null);

  useEffect(() => {
    if (!orderId) return;
    apiFetch(`/api/orders/${encodeURIComponent(orderId)}`)
      .then((res) => {
        if (res?.order) setOrder(res.order);
      })
      .catch(() => {});
  }, [orderId]);

  if (!order) {
    return (
      <div className="min-h-[70vh] bg-ivory flex flex-col items-center justify-center px-4 text-center py-20">
        <h1 className="font-serif text-3xl text-charcoal mb-3">Order not found</h1>
        <p className="text-sm text-charcoal-muted mb-6">
          Check your account orders panel or continue exploring our handcrafted collection.
        </p>
        <Link to="/shop" className="btn-primary">Continue Shopping</Link>
      </div>
    );
  }

  // Normalize snake_case (PostgreSQL) & camelCase (legacy) smoothly
  const orderNumber = order.order_number || order.id;
  const estDelivery = order.estimated_delivery || order.estimatedDelivery || '5–7 Business Days';
  const status = order.payment_status || order.status || 'pending';
  const fulfillment = order.fulfillment_status || order.order_status || 'placed';
  const ref = order.razorpay_payment_id || order.razorpay_order_id || order.paymentRef || 'COD';
  const subtotal = order.subtotal_inr ?? order.subtotal ?? 0;
  const discount = order.discount_inr ?? order.discount ?? 0;
  const shippingFee = order.shipping_inr ?? order.shipping_fee ?? order.shippingFee ?? 0;
  const grandTotal =
    order.grand_total_inr ??
    order.total_inr ??
    order.grandTotal ??
    order.total_amount ??
    Math.max(0, subtotal - discount + shippingFee);
  const couponCode = order.coupon_code || order.couponCode;
  const addr = order.shipping_address_json || order.shipping_address || order.customer || {};
  const customerName = addr.fullName || order.customer_name || '';
  const customerPhone = addr.phone || order.customer_phone || '';
  const customerEmail = addr.email || order.customer_email || '';
  const addressLine = addr.addressLine || addr.address || '';
  const city = addr.city || '';
  const state = addr.state || '';
  const pincode = addr.pincode || '';
  const formattedAddress = [
    addressLine,
    city,
    state && pincode ? `${state} — ${pincode}` : state || pincode,
  ]
    .filter(Boolean)
    .join(', ');
  const items = order.items || [];

  const ownerAlertText = [
    `New Siri Handlooms Order #${orderNumber}`,
    `Name: ${customerName}`,
    `Phone: ${customerPhone}`,
    `Delivery: ${formatINR(shippingFee)}`,
    `Total: ${formatINR(grandTotal)}`,
    `Payment: ${status} (${ref})`,
  ].join('\n');
  const ownerWhatsAppUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(ownerAlertText)}`;

  return (
    <div className="bg-ivory min-h-screen py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-gold/40 rounded-sm shadow-boutique-hover overflow-hidden">
          <div className="bg-maroon text-ivory px-6 sm:px-10 py-10 text-center woven-pattern-bg">
            <div className="w-16 h-16 rounded-full bg-gold/20 border-2 border-gold flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-9 h-9 text-gold-light" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-gold-light font-medium mb-2">
              Dhanyavaad For Supporting Handloom Weavers
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl mb-2">Order Confirmed!</h1>
            <p className="text-sm text-ivory/85">
              Order ID: <strong className="text-gold-light tracking-wider">#{orderNumber}</strong>
            </p>
          </div>

          <div className="p-6 sm:p-10 space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-ivory rounded-sm border border-ivory-deep p-4 flex items-start gap-3">
                <Calendar className="w-5 h-5 text-maroon shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-charcoal-light font-medium">
                    Estimated Delivery
                  </p>
                  <p className="text-sm font-semibold text-charcoal mt-0.5">{estDelivery}</p>
                  <p className="text-[11px] text-charcoal-muted mt-0.5">
                    Dispatches in 24–48 hrs in muslin care bag
                  </p>
                </div>
              </div>

              <div className="bg-ivory rounded-sm border border-ivory-deep p-4 flex items-start gap-3">
                <Package className="w-5 h-5 text-maroon shrink-0 mt-0.5" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-charcoal-light font-medium">
                    Payment &amp; Status
                  </p>
                  <p className="text-sm font-semibold text-green-700 mt-0.5 uppercase">
                    {status} · {fulfillment}
                  </p>
                  <p className="text-[11px] text-charcoal-muted mt-0.5 font-mono truncate">
                    Ref: {ref}
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-ivory-deep rounded-sm p-4">
              <p className="text-xs uppercase tracking-wider font-semibold text-charcoal-light mb-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-maroon" /> Delivering To
              </p>
              <p className="text-sm font-medium text-charcoal">{customerName}</p>
              <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed mt-0.5">
                {formattedAddress}
              </p>
              <p className="text-xs text-charcoal-light mt-1">
                {[customerPhone, customerEmail].filter(Boolean).join(' · ')}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-lg text-charcoal mb-3">Ordered Pieces</h2>
              <div className="divide-y divide-ivory-deep border-y border-ivory-deep">
                {items.map((item, idx) => (
                  <div key={item.id || item.sku || idx} className="py-3.5 flex items-center gap-3.5">
                    <div className="w-14 h-16 rounded-sm overflow-hidden bg-ivory-warm border border-ivory-deep shrink-0">
                      <SafeImage
                        src={item.image_url || item.image}
                        alt={item.product_name || item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-sm text-charcoal truncate">
                        {item.product_name || item.name}
                      </p>
                      <p className="text-xs text-charcoal-light">
                        {item.sku} · Qty: {item.quantity} · {item.fabric}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-maroon shrink-0">
                      {formatINR(item.line_total_inr ?? item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 text-sm max-w-xs ml-auto">
              <div className="flex justify-between text-charcoal-muted">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount {couponCode ? `(${couponCode})` : ''}</span>
                  <span>−{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-charcoal-muted">
                <span>Delivery Charges</span>
                <span>{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-charcoal pt-2 border-t border-ivory-deep">
                <span>Grand Total</span>
                <span className="text-maroon">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href={ownerWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary flex-1"
              >
                <MessageCircle className="w-4 h-4" /> Send Order to Store WhatsApp
              </a>
              <a
                href={buildWhatsAppUrl(
                  `Namaste Siri Handlooms! Checking dispatch update for order #${orderNumber} (${formatINR(grandTotal)}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline flex-1"
              >
                <MessageCircle className="w-4 h-4" /> Track on WhatsApp
              </a>
              <Link to="/shop" className="btn-outline flex-1">
                Continue Shopping <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
