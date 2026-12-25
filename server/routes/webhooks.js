import crypto from 'node:crypto';
import { Router } from 'express';
import { query } from '../db/index.js';
import { verifyWebhookSignature } from '../services/razorpay.js';
import { finalizePaidRazorpayOrder } from '../services/orderService.js';

const router = Router();

/**
 * POST /api/webhooks/razorpay
 * IMPORTANT: Mounted with `express.raw({ type: 'application/json' })` BEFORE `express.json()`
 * so `req.body` is the exact raw Buffer signed by Razorpay.
 */
router.post('/razorpay', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body || {}), 'utf8');

    if (!verifyWebhookSignature(rawBody, signature)) {
      console.warn('[Webhook] Invalid Razorpay HMAC-SHA256 signature rejected');
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }

    let payload;
    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'Malformed JSON webhook payload' });
    }

    const eventType = payload.event || 'unknown';
    const eventId =
      req.headers['x-razorpay-event-id'] ||
      payload.id ||
      `evt_${crypto.createHash('sha256').update(rawBody).digest('hex').slice(0, 20)}`;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = payload.payload?.payment?.entity || {};
      const orderEntity = payload.payload?.order?.entity || {};
      const razorpayOrderId = paymentEntity.order_id || orderEntity.id;
      const razorpayPaymentId = paymentEntity.id || null;

      if (!razorpayOrderId) {
        return res.status(400).json({ error: 'Webhook missing Razorpay order_id' });
      }

      const outcome = await finalizePaidRazorpayOrder({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature: String(signature),
        webhookEvent: { eventId: String(eventId), eventType, payload },
      });

      return res.status(200).json({
        received: true,
        event: eventType,
        duplicate: outcome.duplicate,
        orderNumber: outcome.order?.order_number || null,
      });
    }

    if (eventType === 'payment.failed') {
      const paymentEntity = payload.payload?.payment?.entity || {};
      const razorpayOrderId = paymentEntity.order_id;
      if (razorpayOrderId) {
        await query(
          `INSERT INTO webhook_events (provider, event_id, event_type, payload_json)
           VALUES ('razorpay', $1, $2, $3::jsonb)
           ON CONFLICT (event_id) DO NOTHING`,
          [String(eventId), eventType, JSON.stringify(payload)]
        );
        await query(
          `UPDATE orders
           SET payment_status = 'failed', updated_at = NOW()
           WHERE razorpay_order_id = $1 AND payment_status = 'pending'`,
          [razorpayOrderId]
        );
      }
      return res.status(200).json({ received: true, event: eventType });
    }

    res.status(200).json({ received: true, ignored: true, event: eventType });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
