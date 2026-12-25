import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { query } from '../db/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  createServerOrder,
  finalizePaidRazorpayOrder,
  getOrderByNumber,
} from '../services/orderService.js';
import {
  verifyCheckoutSignature,
  signLocalWebhookPayload,
} from '../services/razorpay.js';

const router = Router();

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.number().int().positive().optional(),
        sku: z.string().trim().min(1).optional(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Order must contain at least one item'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().regex(/^[6-9]\d{9}$|^\+?91[\s-]?[6-9]\d{9}$/, 'Enter a valid Indian mobile number'),
    email: z.string().trim().email().toLowerCase(),
    addressLine: z.string().trim().min(6).max(300),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  }),
  paymentMethod: z.enum(['razorpay', 'cod']),
  couponCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
});

/**
 * POST /api/orders/create
 * Authoritatively calculates subtotal, coupon discount, and shipping fee on the server.
 * Performs atomic stock validation (and atomic decrement for COD orders).
 * Creates a Razorpay order when paymentMethod === 'razorpay'.
 */
router.post('/create', optionalAuth, async (req, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0].message,
        issues: parsed.error.issues,
      });
    }

    const result = await createServerOrder({
      userId: req.user?.id || null,
      items: parsed.data.items,
      shippingAddress: parsed.data.shippingAddress,
      paymentMethod: parsed.data.paymentMethod,
      couponCode: parsed.data.couponCode || null,
      notes: parsed.data.notes || null,
    });

    res.status(201).json({
      order: { ...result.order, items: result.items },
      razorpay: result.razorpay,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

/**
 * POST /api/orders/verify-payment
 * Verifies the client Razorpay checkout signature and idempotently marks paid + decrements stock.
 */
const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
});

router.post('/verify-payment', optionalAuth, async (req, res, next) => {
  try {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Missing payment verification fields' });
    }

    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
    const isValid = verifyCheckoutSignature({
      razorpayOrderId,
      razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!isValid) {
      return res.status(400).json({ error: 'Invalid Razorpay payment signature' });
    }

    const outcome = await finalizePaidRazorpayOrder({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    res.json({
      verified: true,
      duplicate: outcome.duplicate,
      order: outcome.order ? { ...outcome.order, items: outcome.items } : null,
    });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

/**
 * POST /api/orders/simulate-webhook
 * Available ONLY in non-production test mode when live Razorpay keys are absent.
 * Generates a genuinely HMAC-SHA256 signed `payment.captured` payload and
 * dispatches it to our own `/api/webhooks/razorpay` endpoint to prove the real webhook pipeline!
 */
router.post('/simulate-webhook', optionalAuth, async (req, res, next) => {
  try {
    if (config.isProd || config.razorpay.isLiveConfigured) {
      return res.status(403).json({
        error: 'Webhook simulation is disabled in production or when live Razorpay keys are active.',
      });
    }

    const razorpayOrderId = String(req.body?.razorpayOrderId || '').trim();
    if (!razorpayOrderId) {
      return res.status(400).json({ error: 'razorpayOrderId is required' });
    }

    const ordRes = await query(
      `SELECT id, order_number, grand_total_inr FROM orders WHERE razorpay_order_id = $1`,
      [razorpayOrderId]
    );
    const ord = ordRes.rows[0];
    if (!ord) {
      return res.status(404).json({ error: 'Order not found for Razorpay order ID' });
    }

    const paymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    const eventId = `evt_test_${crypto.randomBytes(6).toString('hex')}`;
    const payload = {
      id: eventId,
      entity: 'event',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: paymentId,
            order_id: razorpayOrderId,
            amount: ord.grand_total_inr * 100,
            currency: 'INR',
            status: 'captured',
            method: String(req.body?.method || 'upi'),
          },
        },
      },
    };

    const rawBody = JSON.stringify(payload);
    const signature = signLocalWebhookPayload(rawBody);

    const hookRes = await fetch(`http://127.0.0.1:${config.port}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': signature,
        'X-Razorpay-Event-Id': eventId,
      },
      body: rawBody,
    });
    const hookData = await hookRes.json();
    if (!hookRes.ok) {
      return res.status(hookRes.status).json(hookData);
    }

    const fullOrder = await getOrderByNumber(ord.order_number);
    res.json({
      simulated: true,
      webhookStatus: hookRes.status,
      webhookResponse: hookData,
      order: fullOrder,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/my — Authenticated user's order history from PostgreSQL
 */
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const ordersRes = await query(
      `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    const results = [];
    for (const o of ordersRes.rows) {
      const itemsRes = await query(`SELECT * FROM order_items WHERE order_id = $1`, [o.id]);
      results.push({ ...o, items: itemsRes.rows });
    }
    res.json({ orders: results });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/:orderNumber — Public order status lookup by order number
 */
router.get('/:orderNumber', async (req, res, next) => {
  try {
    const order = await getOrderByNumber(req.params.orderNumber.toUpperCase());
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

export default router;
