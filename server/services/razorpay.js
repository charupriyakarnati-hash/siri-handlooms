import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { config } from '../config.js';

let client = null;

export function getRazorpayClient() {
  if (!config.razorpay.isLiveConfigured) return null;
  if (!client) {
    client = new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret,
    });
  }
  return client;
}

/**
 * Creates a Razorpay order server-side.
 * Falls back to a clearly marked test-mode order ID when live keys are absent.
 */
export async function createRazorpayOrder({ amountInr, receipt, notes = {} }) {
  const amountPaise = Math.round(amountInr * 100);
  const rz = getRazorpayClient();

  if (rz) {
    const order = await rz.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      razorpayOrderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      keyId: config.razorpay.keyId,
      mode: 'live',
    };
  }

  // Test mode when RAZORPAY_KEY_ID / SECRET are not provided
  const testId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
  return {
    razorpayOrderId: testId,
    amountPaise,
    currency: 'INR',
    keyId: 'rzp_test_local_demo',
    mode: 'test',
  };
}

/**
 * Constant-time HMAC-SHA256 verification for Razorpay webhook payloads.
 */
export function verifyWebhookSignature(rawBodyBuffer, signatureHeader) {
  if (!signatureHeader || !rawBodyBuffer) return false;
  const expected = crypto
    .createHmac('sha256', config.razorpay.webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const sigBuf = Buffer.from(String(signatureHeader), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

/**
 * Constant-time HMAC-SHA256 verification for client Checkout callback.
 */
export function verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature }) {
  if (!razorpayOrderId || !razorpayPaymentId || !signature) return false;
  const secret = config.razorpay.isLiveConfigured
    ? config.razorpay.keySecret
    : config.razorpay.webhookSecret;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const sigBuf = Buffer.from(String(signature), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

/**
 * Helper used ONLY in local test mode to sign a simulated webhook request
 * with the exact same HMAC-SHA256 secret enforced by `/api/webhooks/razorpay`.
 */
export function signLocalWebhookPayload(rawJsonString) {
  return crypto
    .createHmac('sha256', config.razorpay.webhookSecret)
    .update(rawJsonString, 'utf8')
    .digest('hex');
}
