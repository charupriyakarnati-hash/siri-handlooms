import crypto from 'node:crypto';
import { config } from '../config.js';
import { query, withTransaction } from '../db/index.js';
import { createRazorpayOrder } from './razorpay.js';
import { sendOrderConfirmationEmail } from './email.js';

export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  return `SH-${year}-${suffix}`;
}

export function calculateEstimatedDelivery() {
  const d = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Sends a non-blocking owner WhatsApp alert via configured webhook/API
 * after an order is committed in PostgreSQL.
 */
export async function notifyOwnerWhatsApp(order, items = [], paymentRef = '') {
  const webhookUrl = process.env.WHATSAPP_WEBHOOK_URL?.trim();
  const ownerPhone = (process.env.OWNER_WHATSAPP_PHONE || '919581747958').trim();
  if (!webhookUrl) return;

  const itemSummary = items
    .map((li) => `${li.quantity}x ${li.sku} (${li.product_name})`)
    .join(', ');

  const message = [
    `New Siri Handlooms Order #${order.order_number}`,
    `Name: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Total: Rs.${order.grand_total_inr}`,
    `Method: ${order.payment_method} (${order.payment_status})`,
    paymentRef ? `Ref/UTR: ${paymentRef}` : null,
    itemSummary ? `Items: ${itemSummary}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: ownerPhone,
        orderNumber: order.order_number,
        message,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.error('[WhatsApp Alert Failed]', err.message);
  }
}

/**
 * Computes authoritative coupon discount on the server inside a DB query/tx.
 */
export async function resolveCoupon(tx, rawCode, subtotalInr) {
  if (!rawCode || !rawCode.trim()) return { coupon: null, discountInr: 0 };
  const code = rawCode.trim().toUpperCase();

  const res = await tx.query(
    `SELECT * FROM coupons WHERE code = $1 AND is_active = TRUE`,
    [code]
  );
  const coupon = res.rows[0];
  if (!coupon) {
    throw new HttpError(400, `Coupon "${code}" is invalid or inactive.`);
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    throw new HttpError(400, `Coupon "${code}" has expired.`);
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    throw new HttpError(400, `Coupon "${code}" has reached its usage limit.`);
  }
  if (subtotalInr < coupon.min_subtotal_inr) {
    throw new HttpError(
      400,
      `Coupon "${code}" requires a minimum subtotal of ₹${coupon.min_subtotal_inr.toLocaleString('en-IN')}.`
    );
  }

  let discountInr = 0;
  if (coupon.discount_type === 'percent') {
    discountInr = Math.round((subtotalInr * coupon.discount_value) / 100);
  } else {
    discountInr = coupon.discount_value;
  }
  if (coupon.max_discount_inr !== null) {
    discountInr = Math.min(discountInr, coupon.max_discount_inr);
  }
  discountInr = Math.min(discountInr, subtotalInr);

  return { coupon, discountInr };
}

/**
 * Calculates authoritative shipping fee on the server.
 * Free above ₹1,999, else ₹99.
 */
export function computeShippingInr(subtotalInr) {
  if (subtotalInr <= 0) return 0;
  return subtotalInr >= config.pricing.freeShippingThresholdInr
    ? 0
    : config.pricing.shippingFeeInr;
}

/**
 * Creates an order with full server-side pricing calculation and
 * atomic `SELECT ... FOR UPDATE` inventory checks inside a PostgreSQL transaction.
 */
export async function createServerOrder({
  userId,
  items,
  shippingAddress,
  paymentMethod,
  paymentReference = null,
  couponCode,
  notes,
}) {
  // Merge duplicate variant/sku requests safely
  const mergedMap = new Map();
  for (const item of items) {
    const key = item.variantId ? `id:${item.variantId}` : `sku:${item.sku}`;
    const prev = mergedMap.get(key) || { ...item, quantity: 0 };
    prev.quantity += item.quantity;
    mergedMap.set(key, prev);
  }
  const normalizedItems = Array.from(mergedMap.values()).sort((a, b) =>
    String(a.variantId || a.sku).localeCompare(String(b.variantId || b.sku))
  );

  // Execute pricing, locking, and DB inserts atomically
  const txResult = await withTransaction(async (tx) => {
    let subtotalInr = 0;
    const lockedLineItems = [];

    for (const reqItem of normalizedItems) {
      let varRes;
      if (reqItem.variantId) {
        varRes = await tx.query(
          `SELECT pv.*, p.id AS p_id, p.name AS product_name, p.images, p.is_active
           FROM product_variants pv
           JOIN products p ON p.id = pv.product_id
           WHERE pv.id = $1
           FOR UPDATE OF pv`,
          [reqItem.variantId]
        );
      } else {
        varRes = await tx.query(
          `SELECT pv.*, p.id AS p_id, p.name AS product_name, p.images, p.is_active
           FROM product_variants pv
           JOIN products p ON p.id = pv.product_id
           WHERE pv.sku = $1
           FOR UPDATE OF pv`,
          [reqItem.sku]
        );
      }

      const v = varRes.rows[0];
      if (!v || !v.is_active) {
        throw new HttpError(
          404,
          `Product variant (${reqItem.sku || reqItem.variantId}) is no longer available.`
        );
      }
      if (v.stock_qty < reqItem.quantity) {
        throw new HttpError(
          409,
          `Insufficient stock for "${v.product_name}" (${v.sku}). Only ${v.stock_qty} left.`
        );
      }

      const lineTotalInr = v.price_inr * reqItem.quantity;
      subtotalInr += lineTotalInr;

      const images = Array.isArray(v.images) ? v.images : [];
      lockedLineItems.push({
        product_id: v.p_id,
        variant_id: v.id,
        sku: v.sku,
        product_name: v.product_name,
        fabric: v.fabric,
        length: v.length,
        image_url: images[0] || null,
        unit_price_inr: v.price_inr,
        quantity: reqItem.quantity,
        line_total_inr: lineTotalInr,
      });
    }

    const { coupon, discountInr } = await resolveCoupon(tx, couponCode, subtotalInr);
    const shippingInr = computeShippingInr(subtotalInr);
    const grandTotalInr = Math.max(0, subtotalInr - discountInr + shippingInr);

    const isDirectUpi = paymentMethod === 'upi_direct';
    const isCod = paymentMethod === 'cod';
    const shouldLockStockNow = isCod || isDirectUpi;

    // Atomically decrement inventory for COD and Direct UPI orders inside the transaction
    let inventoryDeducted = false;
    if (shouldLockStockNow) {
      for (const li of lockedLineItems) {
        const upd = await tx.query(
          `UPDATE product_variants
           SET stock_qty = stock_qty - $1, updated_at = NOW()
           WHERE id = $2 AND stock_qty >= $1
           RETURNING stock_qty`,
          [li.quantity, li.variant_id]
        );
        if (upd.rows.length === 0) {
          throw new HttpError(409, `Oversell prevented: "${li.product_name}" just sold out.`);
        }
      }
      if (coupon) {
        await tx.query(
          `UPDATE coupons SET used_count = used_count + 1 WHERE id = $1`,
          [coupon.id]
        );
      }
      inventoryDeducted = true;
    }

    const orderNumber = generateOrderNumber();
    const estimatedDelivery = calculateEstimatedDelivery();
    const paymentStatus = isCod
      ? 'cod_pending'
      : isDirectUpi
      ? 'pending_verification'
      : 'pending';
    const fulfillmentStatus = isCod || isDirectUpi ? 'confirmed' : 'placed';
    const combinedNotes = [notes, paymentReference ? `Ref: ${paymentReference}` : null]
      .filter(Boolean)
      .join(' | ');

    const orderInsert = await tx.query(
      `INSERT INTO orders (
         order_number, user_id, customer_name, customer_email, customer_phone,
         shipping_address_json, payment_method, payment_status, fulfillment_status,
         subtotal_inr, discount_inr, coupon_code, shipping_inr, grand_total_inr,
         razorpay_payment_id, inventory_deducted, notes, estimated_delivery
       )
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       RETURNING *`,
      [
        orderNumber,
        userId || null,
        shippingAddress.fullName,
        shippingAddress.email.toLowerCase(),
        shippingAddress.phone,
        JSON.stringify(shippingAddress),
        paymentMethod,
        paymentStatus,
        fulfillmentStatus,
        subtotalInr,
        discountInr,
        coupon?.code || null,
        shippingInr,
        grandTotalInr,
        isDirectUpi ? paymentReference || null : null,
        inventoryDeducted,
        combinedNotes || null,
        estimatedDelivery,
      ]
    );
    const order = orderInsert.rows[0];

    for (const li of lockedLineItems) {
      await tx.query(
        `INSERT INTO order_items (
           order_id, product_id, variant_id, sku, product_name,
           fabric, length, image_url, unit_price_inr, quantity, line_total_inr
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          order.id,
          li.product_id,
          li.variant_id,
          li.sku,
          li.product_name,
          li.fabric,
          li.length,
          li.image_url,
          li.unit_price_inr,
          li.quantity,
          li.line_total_inr,
        ]
      );
    }

    // Clear authenticated user's DB cart upon COD or Direct UPI order creation
    if (shouldLockStockNow && userId) {
      await tx.query(`DELETE FROM cart_items WHERE user_id = $1`, [userId]);
    }

    return { order, items: lockedLineItems };
  });

  // For Razorpay orders: create Razorpay order ID outside DB lock and persist it
  let razorpayPayload = null;
  if (paymentMethod === 'razorpay') {
    razorpayPayload = await createRazorpayOrder({
      amountInr: txResult.order.grand_total_inr,
      receipt: txResult.order.order_number,
      notes: {
        order_number: txResult.order.order_number,
        customer_email: txResult.order.customer_email,
      },
    });
    const updated = await query(
      `UPDATE orders
       SET razorpay_order_id = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [razorpayPayload.razorpayOrderId, txResult.order.id]
    );
    txResult.order = updated.rows[0];
  } else {
    // Queue email + fire automatic owner WhatsApp alert (non-blocking for checkout)
    await sendOrderConfirmationEmail(txResult.order, txResult.items);
    void notifyOwnerWhatsApp(txResult.order, txResult.items, paymentReference || 'COD');
  }

  return {
    order: txResult.order,
    items: txResult.items,
    razorpay: razorpayPayload,
  };
}

/**
 * Idempotently marks a Razorpay order paid and atomically decrements inventory.
 * Safe to invoke from BOTH webhook AND client verify-payment callback!
 */
export async function finalizePaidRazorpayOrder({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature = null,
  webhookEvent = null,
}) {
  const outcome = await withTransaction(async (tx) => {
    if (webhookEvent?.eventId) {
      const evCheck = await tx.query(
        `INSERT INTO webhook_events (provider, event_id, event_type, payload_json)
         VALUES ('razorpay', $1, $2, $3::jsonb)
         ON CONFLICT (event_id) DO NOTHING
         RETURNING id`,
        [webhookEvent.eventId, webhookEvent.eventType, JSON.stringify(webhookEvent.payload)]
      );
      if (evCheck.rows.length === 0) {
        return { duplicate: true, order: null, items: [] };
      }
    }

    const ordRes = await tx.query(
      `SELECT * FROM orders WHERE razorpay_order_id = $1 FOR UPDATE`,
      [razorpayOrderId]
    );
    const order = ordRes.rows[0];
    if (!order) {
      throw new HttpError(404, `Order for Razorpay ID ${razorpayOrderId} not found.`);
    }

    const itemsRes = await tx.query(
      `SELECT * FROM order_items WHERE order_id = $1 ORDER BY variant_id ASC`,
      [order.id]
    );
    const items = itemsRes.rows;

    // Idempotency guard: if already marked paid & stock deducted, do not double-decrement!
    if (order.payment_status === 'paid' && order.inventory_deducted) {
      return { duplicate: true, order, items };
    }

    // Atomically lock and decrement each ordered variant
    if (!order.inventory_deducted) {
      for (const li of items) {
        const upd = await tx.query(
          `UPDATE product_variants
           SET stock_qty = stock_qty - $1, updated_at = NOW()
           WHERE id = $2 AND stock_qty >= $1
           RETURNING stock_qty`,
          [li.quantity, li.variant_id]
        );
        if (upd.rows.length === 0) {
          throw new HttpError(
            409,
            `Stock exhausted before payment capture for SKU ${li.sku}. Manual refund required.`
          );
        }
      }
      if (order.coupon_code) {
        await tx.query(
          `UPDATE coupons SET used_count = used_count + 1 WHERE code = $1`,
          [order.coupon_code]
        );
      }
    }

    const updatedOrderRes = await tx.query(
      `UPDATE orders
       SET payment_status = 'paid',
           fulfillment_status = CASE WHEN fulfillment_status = 'placed' THEN 'confirmed' ELSE fulfillment_status END,
           razorpay_payment_id = COALESCE($1, razorpay_payment_id),
           razorpay_signature = COALESCE($2, razorpay_signature),
           inventory_deducted = TRUE,
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [razorpayPaymentId || null, razorpaySignature || null, order.id]
    );

    const updatedOrder = updatedOrderRes.rows[0];
    if (updatedOrder.user_id) {
      await tx.query(`DELETE FROM cart_items WHERE user_id = $1`, [updatedOrder.user_id]);
    }

    return { duplicate: false, order: updatedOrder, items };
  });

  if (!outcome.duplicate && outcome.order) {
    await sendOrderConfirmationEmail(outcome.order, outcome.items);
    void notifyOwnerWhatsApp(
      outcome.order,
      outcome.items,
      outcome.order.razorpay_payment_id || razorpayOrderId
    );
  }

  return outcome;
}

/**
 * Fetches full order details including immutable line items.
 */
export async function getOrderByNumber(orderNumber) {
  const ordRes = await query(`SELECT * FROM orders WHERE order_number = $1`, [orderNumber]);
  const order = ordRes.rows[0];
  if (!order) return null;
  const itemsRes = await query(`SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC`, [
    order.id,
  ]);
  return { ...order, items: itemsRes.rows };
}
