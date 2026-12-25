import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { resolveCoupon, computeShippingInr } from '../services/orderService.js';

const router = Router();

function formatProductRow(row, variants = []) {
  const defaultVariant = variants.find((v) => v.is_default) || variants[0];
  return {
    id: row.slug, // keeps frontend routes `/product/:slug` seamless
    dbId: Number(row.id),
    slug: row.slug,
    sku: defaultVariant?.sku || '',
    name: row.name,
    category: row.category,
    categoryLabel: row.category_label,
    price: defaultVariant?.price_inr ?? 0,
    originalPrice: defaultVariant?.original_price_inr ?? 0,
    fabric: defaultVariant?.fabric || '',
    length: defaultVariant?.length || '',
    weight: defaultVariant?.weight || '',
    stock: defaultVariant?.stock_qty ?? 0,
    defaultVariantId: defaultVariant ? Number(defaultVariant.id) : null,
    variants: variants.map((v) => ({
      id: Number(v.id),
      sku: v.sku,
      fabric: v.fabric,
      length: v.length,
      weight: v.weight,
      priceInr: Number(v.price_inr),
      originalPriceInr: Number(v.original_price_inr),
      stockQty: Number(v.stock_qty),
      isDefault: Boolean(v.is_default),
    })),
    color: row.color,
    colorHex: row.color_hex,
    origin: row.origin,
    care: row.care_instructions,
    badge: row.badge,
    isBestSeller: Boolean(row.is_best_seller),
    isNew: Boolean(row.is_new),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    description: row.description,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    images: Array.isArray(row.images) ? row.images : [],
    isActive: Boolean(row.is_active),
  };
}

router.get('/products', async (req, res, next) => {
  try {
    const { category, q, fabric, color, maxPrice, sort } = req.query;

    const prodRes = await query(
      `SELECT * FROM products WHERE is_active = TRUE ORDER BY is_best_seller DESC, id ASC`
    );
    const varRes = await query(
      `SELECT * FROM product_variants ORDER BY is_default DESC, id ASC`
    );

    const variantsByProd = new Map();
    for (const v of varRes.rows) {
      const k = String(v.product_id);
      if (!variantsByProd.has(k)) variantsByProd.set(k, []);
      variantsByProd.get(k).push(v);
    }

    let items = prodRes.rows.map((row) =>
      formatProductRow(row, variantsByProd.get(String(row.id)) || [])
    );

    if (category && category !== 'all') {
      items = items.filter((p) => p.category === category);
    }
    if (fabric && fabric !== 'All') {
      items = items.filter((p) => p.variants.some((v) => v.fabric === fabric));
    }
    if (color && color !== 'All') {
      items = items.filter((p) => p.color.toLowerCase() === String(color).toLowerCase());
    }
    if (maxPrice) {
      const limit = Number(maxPrice);
      if (Number.isFinite(limit)) items = items.filter((p) => p.price <= limit);
    }
    if (q && String(q).trim()) {
      const term = String(q).trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.categoryLabel.toLowerCase().includes(term) ||
          p.fabric.toLowerCase().includes(term) ||
          p.color.toLowerCase().includes(term) ||
          p.origin.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term)
      );
    }

    if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'newest') items.sort((a, b) => Number(b.isNew) - Number(a.isNew));

    res.json({ products: items });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slugOrId', async (req, res, next) => {
  try {
    const key = req.params.slugOrId;
    const isNum = /^\d+$/.test(key);
    const prodRes = await query(
      isNum
        ? `SELECT * FROM products WHERE id = $1 AND is_active = TRUE`
        : `SELECT * FROM products WHERE slug = $1 AND is_active = TRUE`,
      [isNum ? Number(key) : key]
    );
    const row = prodRes.rows[0];
    if (!row) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const varRes = await query(
      `SELECT * FROM product_variants WHERE product_id = $1 ORDER BY is_default DESC, id ASC`,
      [row.id]
    );
    res.json({ product: formatProductRow(row, varRes.rows) });
  } catch (err) {
    next(err);
  }
});

const validateCouponSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotalInr: z.number().nonnegative(),
});

router.post('/coupons/validate', async (req, res, next) => {
  try {
    const parsed = validateCouponSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid coupon validation payload' });
    }
    const { code, subtotalInr } = parsed.data;
    const { coupon, discountInr } = await resolveCoupon(
      { query },
      code,
      Math.round(subtotalInr)
    );
    const shippingInr = computeShippingInr(subtotalInr);

    res.json({
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discount_type,
        discountValue: coupon.discount_value,
        minSubtotalInr: coupon.min_subtotal_inr,
      },
      discountInr,
      shippingInr,
      grandTotalInr: Math.max(0, Math.round(subtotalInr) - discountInr + shippingInr),
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
