import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();
router.use(optionalAuth);

function resolveOwner(req) {
  if (req.user?.id) return { userId: req.user.id, sessionId: null };
  const sid = String(req.headers['x-session-id'] || '').trim();
  if (sid && sid.length >= 6 && sid.length <= 128) {
    return { userId: null, sessionId: sid };
  }
  return null;
}

const cartAddSchema = z.object({
  variantId: z.number().int().positive().optional(),
  sku: z.string().trim().min(1).optional(),
  quantity: z.number().int().min(1).max(20).default(1),
});

router.get('/cart', async (req, res, next) => {
  try {
    const owner = resolveOwner(req);
    if (!owner) return res.json({ items: [] });

    const where = owner.userId ? 'ci.user_id = $1' : 'ci.user_id IS NULL AND ci.session_id = $1';
    const val = owner.userId || owner.sessionId;

    const result = await query(
      `SELECT ci.id, ci.quantity, ci.variant_id, ci.product_id,
              p.slug, p.name, p.category_label, p.color, p.images,
              pv.sku, pv.fabric, pv.length, pv.price_inr, pv.original_price_inr, pv.stock_qty
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN product_variants pv ON pv.id = ci.variant_id
       WHERE ${where}
       ORDER BY ci.id ASC`,
      [val]
    );

    const items = result.rows.map((r) => ({
      cartItemId: Number(r.id),
      id: r.slug,
      dbProductId: Number(r.product_id),
      variantId: Number(r.variant_id),
      sku: r.sku,
      name: r.name,
      categoryLabel: r.category_label,
      color: r.color,
      fabric: r.fabric,
      length: r.length,
      price: Number(r.price_inr),
      originalPrice: Number(r.original_price_inr),
      stockQty: Number(r.stock_qty),
      image: Array.isArray(r.images) ? r.images[0] : null,
      quantity: Number(r.quantity),
    }));

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/cart', async (req, res, next) => {
  try {
    const owner = resolveOwner(req);
    if (!owner) {
      return res.status(400).json({ error: 'Provide Authorization Bearer token or x-session-id header' });
    }
    const parsed = cartAddSchema.safeParse(req.body);
    if (!parsed.success || (!parsed.data.variantId && !parsed.data.sku)) {
      return res.status(400).json({ error: 'Provide variantId or sku and quantity' });
    }

    const varRes = parsed.data.variantId
      ? await query(`SELECT * FROM product_variants WHERE id = $1`, [parsed.data.variantId])
      : await query(`SELECT * FROM product_variants WHERE sku = $1`, [parsed.data.sku]);

    const v = varRes.rows[0];
    if (!v) return res.status(404).json({ error: 'Variant not found' });
    if (v.stock_qty < 1) return res.status(409).json({ error: 'This weave is currently out of stock' });

    const qty = Math.min(parsed.data.quantity, v.stock_qty);

    if (owner.userId) {
      await query(
        `INSERT INTO cart_items (user_id, product_id, variant_id, quantity)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, variant_id) WHERE user_id IS NOT NULL
         DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $5), updated_at = NOW()`,
        [owner.userId, v.product_id, v.id, qty, v.stock_qty]
      );
    } else {
      await query(
        `INSERT INTO cart_items (session_id, product_id, variant_id, quantity)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (session_id, variant_id) WHERE user_id IS NULL AND session_id IS NOT NULL
         DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $5), updated_at = NOW()`,
        [owner.sessionId, v.product_id, v.id, qty, v.stock_qty]
      );
    }

    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/cart/:variantId', async (req, res, next) => {
  try {
    const owner = resolveOwner(req);
    if (!owner) return res.status(400).json({ error: 'Missing session or auth' });
    const variantId = Number(req.params.variantId);
    const quantity = Number(req.body?.quantity);
    if (!Number.isInteger(variantId) || !Number.isInteger(quantity)) {
      return res.status(400).json({ error: 'Invalid variantId or quantity' });
    }

    const where = owner.userId
      ? 'user_id = $1 AND variant_id = $2'
      : 'user_id IS NULL AND session_id = $1 AND variant_id = $2';
    const val = owner.userId || owner.sessionId;

    if (quantity <= 0) {
      await query(`DELETE FROM cart_items WHERE ${where}`, [val, variantId]);
    } else {
      const vRes = await query(`SELECT stock_qty FROM product_variants WHERE id = $1`, [variantId]);
      const maxQty = vRes.rows[0]?.stock_qty ?? quantity;
      const safeQty = Math.min(quantity, Math.max(1, maxQty));
      await query(
        `UPDATE cart_items SET quantity = $3, updated_at = NOW() WHERE ${where}`,
        [val, variantId, safeQty]
      );
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/:variantId', async (req, res, next) => {
  try {
    const owner = resolveOwner(req);
    if (!owner) return res.status(400).json({ error: 'Missing session or auth' });
    const variantId = Number(req.params.variantId);
    const where = owner.userId
      ? 'user_id = $1 AND variant_id = $2'
      : 'user_id IS NULL AND session_id = $1 AND variant_id = $2';
    await query(`DELETE FROM cart_items WHERE ${where}`, [owner.userId || owner.sessionId, variantId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Wishlist endpoints
router.get('/wishlist', async (req, res, next) => {
  try {
    const owner = resolveOwner(req);
    if (!owner) return res.json({ slugs: [] });
    const where = owner.userId ? 'w.user_id = $1' : 'w.user_id IS NULL AND w.session_id = $1';
    const resRows = await query(
      `SELECT p.slug FROM wishlist_items w JOIN products p ON p.id = w.product_id WHERE ${where}`,
      [owner.userId || owner.sessionId]
    );
    res.json({ slugs: resRows.rows.map((r) => r.slug) });
  } catch (err) {
    next(err);
  }
});

router.post('/wishlist/toggle', async (req, res, next) => {
  try {
    const owner = resolveOwner(req);
    if (!owner) return res.status(400).json({ error: 'Missing session or auth' });
    const slug = String(req.body?.slug || '').trim();
    if (!slug) return res.status(400).json({ error: 'Product slug is required' });

    const prodRes = await query(`SELECT id FROM products WHERE slug = $1`, [slug]);
    const prod = prodRes.rows[0];
    if (!prod) return res.status(404).json({ error: 'Product not found' });

    const where = owner.userId
      ? 'user_id = $1 AND product_id = $2'
      : 'user_id IS NULL AND session_id = $1 AND product_id = $2';
    const val = owner.userId || owner.sessionId;

    const existing = await query(`SELECT id FROM wishlist_items WHERE ${where}`, [val, prod.id]);
    if (existing.rows.length > 0) {
      await query(`DELETE FROM wishlist_items WHERE id = $1`, [existing.rows[0].id]);
      return res.json({ wishlisted: false });
    }

    if (owner.userId) {
      await query(
        `INSERT INTO wishlist_items (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [owner.userId, prod.id]
      );
    } else {
      await query(
        `INSERT INTO wishlist_items (session_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [owner.sessionId, prod.id]
      );
    }
    res.json({ wishlisted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
