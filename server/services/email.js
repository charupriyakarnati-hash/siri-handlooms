import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { query } from '../db/index.js';

let transporter = null;

function getTransporter() {
  if (!config.smtp.isConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

const fmtINR = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

/**
 * Sends an order confirmation email via SMTP (when configured) and always
 * records a durable audit entry in `email_notifications`.
 */
export async function sendOrderConfirmationEmail(order, items) {
  const lines = items
    .map(
      (i) =>
        `  • ${i.product_name} (${i.sku}) × ${i.quantity} — ${fmtINR(i.line_total_inr)}`
    )
    .join('\n');

  const addr = order.shipping_address_json || {};
  const subject = `Order Confirmed #${order.order_number} — Siri Handlooms`;
  const bodyText = [
    `Namaste ${order.customer_name},`,
    '',
    `Thank you for supporting Telangana handloom weavers! Your order #${order.order_number} is confirmed.`,
    '',
    `Status: ${order.payment_status.toUpperCase()} / ${order.fulfillment_status.toUpperCase()}`,
    `Payment Method: ${order.payment_method.toUpperCase()}`,
    `Estimated Delivery: ${order.estimated_delivery}`,
    '',
    'Items Ordered:',
    lines,
    '',
    `Subtotal: ${fmtINR(order.subtotal_inr)}`,
    order.discount_inr > 0
      ? `Discount (${order.coupon_code || 'PROMO'}): -${fmtINR(order.discount_inr)}`
      : null,
    `Shipping: ${order.shipping_inr === 0 ? 'FREE' : fmtINR(order.shipping_inr)}`,
    `Grand Total: ${fmtINR(order.grand_total_inr)}`,
    '',
    'Delivering To:',
    `${addr.fullName || order.customer_name}`,
    `${addr.addressLine || ''}`,
    `${addr.city || ''}, ${addr.state || ''} — ${addr.pincode || ''}`,
    '',
    'With gratitude,',
    'Siri Handlooms Studio, Bhoodan Pochampally, Telangana',
    'care@sirihandlooms.in | +91 98480 12345',
  ]
    .filter((l) => l !== null)
    .join('\n');

  const smtp = getTransporter();
  let status = 'logged';
  let providerMsg = 'SMTP not configured — logged in email_notifications outbox';

  if (smtp) {
    try {
      const info = await smtp.sendMail({
        from: config.smtp.from,
        to: order.customer_email,
        subject,
        text: bodyText,
      });
      status = 'sent';
      providerMsg = info.messageId || 'Sent via SMTP';
    } catch (err) {
      status = 'failed';
      providerMsg = err.message;
      console.error('[Email] SMTP dispatch failed:', err.message);
    }
  } else {
    console.log(`[Email] Confirmation logged for ${order.customer_email} (#${order.order_number})`);
  }

  await query(
    `INSERT INTO email_notifications (order_id, recipient, subject, body_text, status, provider_msg)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [order.id, order.customer_email, subject, bodyText, status, providerMsg]
  );

  return { status, providerMsg };
}
