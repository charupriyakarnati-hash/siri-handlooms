import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db/index.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// All admin endpoints strictly require valid JWT + role === 'admin'
router.use(requireAdmin);

// 1. Dashboard Overview KPIs
router.get('/overview', async (_req, res, next) => {
  try {
    const [statsRes, lowStockRes, activeCouponsRes, recentEmailsRes] = await Promise.all([
      query(`
        SELECT
          COUNT(*)::int AS total_orders,
          COALESCE(SUM(CASE WHEN payment_status IN ('paid','cod_pending') AND fulfillment_status != 'cancelled' THEN grand_total_inr ELSE 0 END), 0)::int AS revenue_inr,
          COUNT(*) FILTER (WHERE payment_status = 'paid')::int AS paid_orders,
          COUNT(*) FILTER (WHERE payment_method = 'cod' AND fulfillment_status != 'cancelled')::int AS cod_orders,
          COUNT(*) FILTER (WHERE fulfillment_status IN ('placed','confirmed','packed'))::int AS pending_fulfillment
        FROM orders
      `),
      query(`
        SELECT pv.id, pv.sku, pv.fabric, pv.stock_qty, pv.price_inr, p.name AS product_name
        FROM product_variants pv
        JOIN products p ON p.id = pv.product_id
        WHERE pv.stock_qty <= 3
        ORDER BY pv.stock_qty ASC, pv.id ASC
        LIMIT 12
      `),
      query(`SELECT COUNT(*)::int AS count FROM coupons WHERE is_active = TRUE`),
      query(`SELECT * FROM email_notifications ORDER BY created_at DESC LIMIT 10`),
    ]);

    res.json({
      stats: statsRes.rows[0],
      lowStock: lowStockRes.rows,
      activeCouponsCount: activeCouponsRes.rows[0]?.count || 0,
      recentEmails: recentEmailsRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

// 2. Products & Variants CRUD
router.get('/products', async (_req, res, next) => {
  try {
    const prodRes = await query(`SELECT * FROM products ORDER BY id DESC`);
    const varRes = await query(`SELECT * FROM product_variants ORDER BY id ASC`);
    const byProd = new Map();
    for (const v of varRes.rows) {
      const k = String(v.product_id);
      if (!byProd.has(k)) byProd.set(k, []);
      byProd.get(k).push(v);
    }
    res.json({
      products: prodRes.rows.map((p) => ({
        ...p,
        variants: byProd.get(String(p.id)) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

const createProductSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2),
  categoryLabel: z.string().trim().min(2),
  description: z.string().trim().min(10),
  color: z.string().trim().min(2),
  colorHex: z.string().trim().default('#7A1C1C'),
  origin: z.string().trim().default('Telangana, India'),
  careInstructions: z.string().trim().default('Dry Clean Only'),
  badge: z.string().trim().optional().nullable(),
  images: z.array(z.string().trim()).min(1).default(['/images/cat-ikkat-maroon.jpg']),
  isBestSeller: z.boolean().optional(),
  isNew: z.boolean().optional(),
  variant: z.object({
    sku: z.string().trim().min(2).max(40).toUpperCase(),
    fabric: z.string().trim().min(2),
    length: z.string().trim().min(2),
    weight: z.string().trim().optional(),
    priceInr: z.number().int().positive(),
    originalPriceInr: z.number().int().positive(),
    stockQty: z.number().int().min(0),
  }),
});

router.post('/products', async (req, res, next) => {
  try {
    const parsed = createProductSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;

    const created = await withTransaction(async (tx) => {
      const pRes = await tx.query(
        `INSERT INTO products (
           slug, name, category, category_label, description, images, color, color_hex,
           origin, care_instructions, badge, is_best_seller, is_new, is_active
         )
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,TRUE)
         RETURNING *`,
        [
          d.slug, d.name, d.category, d.categoryLabel, d.description,
          JSON.stringify(d.images), d.color, d.colorHex, d.origin,
          d.careInstructions, d.badge || null, Boolean(d.isBestSeller), Boolean(d.isNew),
        ]
      );
      const product = pRes.rows[0];
      const vRes = await tx.query(
        `INSERT INTO product_variants (
           product_id, sku, fabric, length, weight, price_inr, original_price_inr, stock_qty, is_default
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE)
         RETURNING *`,
        [
          product.id, d.variant.sku, d.variant.fabric, d.variant.length,
          d.variant.weight || '500 g', d.variant.priceInr, d.variant.originalPriceInr, d.variant.stockQty,
        ]
      );
      return { ...product, variants: [vRes.rows[0]] };
    });

    res.status(201).json({ product: created });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Product slug or SKU already exists.' });
    }
    next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, badge, isActive, isBestSeller, description } = req.body || {};
    const result = await query(
      `UPDATE products
       SET name = COALESCE($1, name),
           badge = COALESCE($2, badge),
           is_active = COALESCE($3, is_active),
           is_best_seller = COALESCE($4, is_best_seller),
           description = COALESCE($5, description),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [name ?? null, badge ?? null, isActive ?? null, isBestSeller ?? null, description ?? null, id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const del = await query(`DELETE FROM products WHERE id = $1 RETURNING id`, [id]);
    if (!del.rows[0]) return res.status(404).json({ error: 'Product not found' });
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// Variants CRUD
const variantPatchSchema = z.object({
  priceInr: z.number().int().min(0).optional(),
  originalPriceInr: z.number().int().min(0).optional(),
  stockQty: z.number().int().min(0).optional(),
  fabric: z.string().trim().min(2).optional(),
  length: z.string().trim().min(2).optional(),
});

router.post('/products/:id/variants', async (req, res, next) => {
  try {
    const productId = Number(req.params.id);
    const schema = z.object({
      sku: z.string().trim().min(2).max(40).toUpperCase(),
      fabric: z.string().trim().min(2),
      length: z.string().trim().min(2),
      weight: z.string().trim().optional(),
      priceInr: z.number().int().positive(),
      originalPriceInr: z.number().int().positive(),
      stockQty: z.number().int().min(0),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
    const v = parsed.data;
    const result = await query(
      `INSERT INTO product_variants (product_id, sku, fabric, length, weight, price_inr, original_price_inr, stock_qty)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [productId, v.sku, v.fabric, v.length, v.weight || '500 g', v.priceInr, v.originalPriceInr, v.stockQty]
    );
    res.status(201).json({ variant: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'SKU already exists' });
    next(err);
  }
});

router.patch('/variants/:variantId', async (req, res, next) => {
  try {
    const variantId = Number(req.params.variantId);
    const parsed = variantPatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
    const d = parsed.data;
    const result = await query(
      `UPDATE product_variants
       SET price_inr = COALESCE($1, price_inr),
           original_price_inr = COALESCE($2, original_price_inr),
           stock_qty = COALESCE($3, stock_qty),
           fabric = COALESCE($4, fabric),
           length = COALESCE($5, length),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [d.priceInr ?? null, d.originalPriceInr ?? null, d.stockQty ?? null, d.fabric ?? null, d.length ?? null, variantId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Variant not found' });
    res.json({ variant: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/variants/:variantId', async (req, res, next) => {
  try {
    const id = Number(req.params.variantId);
    const del = await query(`DELETE FROM product_variants WHERE id = $1 RETURNING id`, [id]);
    if (!del.rows[0]) return res.status(404).json({ error: 'Variant not found' });
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// 3. Coupons CRUD
router.get('/coupons', async (_req, res, next) => {
  try {
    const result = await query(`SELECT * FROM coupons ORDER BY id DESC`);
    res.json({ coupons: result.rows });
  } catch (err) {
    next(err);
  }
});

const couponSchema = z.object({
  code: z.string().trim().min(3).max(30).toUpperCase(),
  description: z.string().trim().min(3).max(160),
  discountType: z.enum(['percent', 'flat']),
  discountValue: z.number().int().positive(),
  minSubtotalInr: z.number().int().min(0).default(0),
  maxDiscountInr: z.number().int().positive().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().default(true),
});

router.post('/coupons', async (req, res, next) => {
  try {
    const parsed = couponSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
    const c = parsed.data;
    const result = await query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_subtotal_inr, max_discount_inr, usage_limit, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [c.code, c.description, c.discountType, c.discountValue, c.minSubtotalInr, c.maxDiscountInr ?? null, c.usageLimit ?? null, c.isActive]
    );
    res.status(201).json({ coupon: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Coupon code already exists' });
    next(err);
  }
});

router.patch('/coupons/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { isActive, usageLimit, description } = req.body || {};
    const result = await query(
      `UPDATE coupons
       SET is_active = COALESCE($1, is_active),
           usage_limit = COALESCE($2, usage_limit),
           description = COALESCE($3, description)
       WHERE id = $4
       RETURNING *`,
      [isActive ?? null, usageLimit ?? null, description ?? null, id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Coupon not found' });
    res.json({ coupon: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await query(`DELETE FROM coupons WHERE id = $1`, [id]);
    res.json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
});

// 4. Orders Fulfillment & Transactional Cancel Restock
router.get('/orders', async (_req, res, next) => {
  try {
    const ordersRes = await query(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 100`);
    const itemsRes = await query(`SELECT * FROM order_items ORDER BY id ASC`);
    const byOrder = new Map();
    for (const i of itemsRes.rows) {
      const k = String(i.order_id);
      if (!byOrder.has(k)) byOrder.set(k, []);
      byOrder.get(k).push(i);
    }
    res.json({
      orders: ordersRes.rows.map((o) => ({
        ...o,
        items: byOrder.get(String(o.id)) || [],
      })),
    });
  } catch (err) {
    next(err);
  }
});

const orderStatusSchema = z.object({
  fulfillmentStatus: z.enum(['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'cod_pending', 'refunded']).optional(),
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const orderId = Number(req.params.id);
    const parsed = orderStatusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid status value' });
    const { fulfillmentStatus, paymentStatus } = parsed.data;

    const updated = await withTransaction(async (tx) => {
      const ordRes = await tx.query(`SELECT * FROM orders WHERE id = $1 FOR UPDATE`, [orderId]);
      const order = ordRes.rows[0];
      if (!order) return null;

      let inventoryDeducted = order.inventory_deducted;

      // Automatically restock variants inside transaction when cancelling an order with deducted stock
      if (fulfillmentStatus === 'cancelled' && order.fulfillment_status !== 'cancelled' && order.inventory_deducted) {
        const itemsRes = await tx.query(`SELECT variant_id, quantity FROM order_items WHERE order_id = $1`, [orderId]);
        for (const li of itemsRes.rows) {
          if (li.variant_id) {
            await tx.query(
              `UPDATE product_variants SET stock_qty = stock_qty + $1, updated_at = NOW() WHERE id = $2`,
              [li.quantity, li.variant_id]
            );
          }
        }
        inventoryDeducted = false;
      }

      const updRes = await tx.query(
        `UPDATE orders
         SET fulfillment_status = COALESCE($1, fulfillment_status),
             payment_status = COALESCE($2, payment_status),
             inventory_deducted = $3,
             updated_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [fulfillmentStatus ?? null, paymentStatus ?? null, inventoryDeducted, orderId]
      );
      return updRes.rows[0];
    });

    if (!updated) return res.status(404).json({ error: 'Order not found' });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
