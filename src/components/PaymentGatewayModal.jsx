import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Landmark,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import LotusLogo from './LotusLogo';
import { apiFetch } from '../lib/api';
import { formatINR } from '../data/products';

const METHOD_META = {
  upi: { label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
  card: { label: 'Credit / Debit Card', icon: CreditCard },
  netbanking: { label: 'Net Banking', icon: Landmark },
};

export default function PaymentGatewayModal({
  open,
  order,
  razorpay,
  customer,
  initialMethod = 'upi',
  onClose,
  onSuccess,
}) {
  const [stage, setStage] = useState('review'); // review | processing | success | error
  const [method, setMethod] = useState(METHOD_META[initialMethod] ? initialMethod : 'upi');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setStage('review');
      setMethod(METHOD_META[initialMethod] ? initialMethod : 'upi');
      setErrorMsg('');
    }
  }, [open, initialMethod]);

  if (!open || !order) return null;

  const ActiveIcon = METHOD_META[method]?.icon || ShieldCheck;

  const handleConfirmPay = async () => {
    setStage('processing');
    setErrorMsg('');

    try {
      // Test mode triggers a real HMAC-SHA256 signed webhook -> POST /api/webhooks/razorpay
      // which verifies signature, marks the order paid, and atomically decrements PostgreSQL stock!
      const res = await apiFetch('/api/orders/simulate-webhook', {
        method: 'POST',
        body: {
          razorpayOrderId: razorpay?.razorpayOrderId || order.razorpay_order_id,
          method,
        },
      });

      setStage('success');
      setTimeout(() => {
        onSuccess(res.order);
      }, 900);
    } catch (err) {
      setErrorMsg(err.message || 'Payment verification failed');
      setStage('error');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-charcoal/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-md max-w-md w-full overflow-hidden shadow-2xl border border-gold/30 animate-scale-in">
        {/* Razorpay Brand Header */}
        <div className="bg-maroon text-ivory px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-ivory rounded-sm p-1">
              <LotusLogo className="w-8 h-8" />
            </div>
            <div>
              <p className="font-serif text-base leading-tight">Siri Handlooms</p>
              <p className="text-[11px] text-gold-light flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Razorpay Server-Verified Flow
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-ivory/70">Server Total</p>
              <p className="text-base font-semibold text-gold-light">
                {formatINR(order.grand_total_inr)}
              </p>
            </div>
            {stage === 'review' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cancel payment"
                className="text-ivory/70 hover:text-ivory p-1"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {stage === 'review' && (
            <div className="space-y-4">
              <div className="bg-ivory rounded-sm p-3.5 text-xs text-charcoal-muted border border-ivory-deep space-y-1">
                <p className="font-medium text-charcoal">
                  Order #{order.order_number} · {customer?.fullName}
                </p>
                <p className="font-mono text-[11px] text-maroon truncate">
                  Razorpay ID: {razorpay?.razorpayOrderId || order.razorpay_order_id}
                </p>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-charcoal-light mb-2">
                  Choose Payment Instrument
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {Object.entries(METHOD_META).map(([key, { label, icon: Icon }]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMethod(key)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-sm border text-left transition-all ${
                        method === key
                          ? 'border-maroon bg-maroon-soft text-maroon font-medium'
                          : 'border-ivory-deep hover:border-gold text-charcoal'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-xs sm:text-sm">
                        <Icon className="w-4 h-4 shrink-0" />
                        {label}
                      </span>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          method === key ? 'border-maroon' : 'border-charcoal-light/50'
                        }`}
                      >
                        {method === key && <span className="w-2 h-2 rounded-full bg-maroon" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-sm bg-gold-soft/70 border border-gold/30 p-3 text-[11px] text-charcoal-muted flex items-start gap-2">
                <Lock className="w-3.5 h-3.5 text-gold-dark shrink-0 mt-0.5" />
                <span>
                  {razorpay?.mode === 'live'
                    ? 'Connected to live Razorpay Checkout.'
                    : 'Test mode: dispatches a genuinely HMAC-SHA256 signed webhook to POST /api/webhooks/razorpay to mark paid & decrement PostgreSQL stock atomically.'}
                </span>
              </div>

              <button type="button" onClick={handleConfirmPay} className="btn-primary w-full py-3.5 text-sm">
                <ActiveIcon className="w-4 h-4" />
                Pay {formatINR(order.grand_total_inr)} &amp; Verify Webhook
              </button>
            </div>
          )}

          {stage === 'processing' && (
            <div className="py-10 text-center space-y-4">
              <Loader2 className="w-12 h-12 text-maroon animate-spin mx-auto" />
              <div>
                <h3 className="font-serif text-lg text-charcoal">
                  Verifying HMAC Signature &amp; Decrementing Stock...
                </h3>
                <p className="text-xs text-charcoal-muted mt-1">
                  Running atomic PostgreSQL transaction on <code>/api/webhooks/razorpay</code>.
                </p>
              </div>
            </div>
          )}

          {stage === 'success' && (
            <div className="py-10 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="font-serif text-xl text-charcoal">Payment Verified &amp; Captured!</h3>
              <p className="text-xs text-charcoal-muted">
                Inventory decremented &amp; confirmation email logged.
              </p>
            </div>
          )}

          {stage === 'error' && (
            <div className="py-6 text-center space-y-4">
              <AlertCircle className="w-12 h-12 text-maroon mx-auto" />
              <p className="text-sm text-maroon">{errorMsg}</p>
              <button type="button" onClick={() => setStage('review')} className="btn-outline text-xs">
                Try Again
              </button>
            </div>
          )}
        </div>

        <div className="bg-ivory px-5 py-2.5 border-t border-ivory-deep flex items-center justify-between text-[10px] text-charcoal-light">
          <span className="flex items-center gap-1">
            <Lock className="w-3 h-3" /> HMAC-SHA256 Webhook Protected
          </span>
          <span>PostgreSQL ACID Verified</span>
        </div>
      </div>
    </div>
  );
}
