import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { initDb, query, withTransaction, closeDb } from './index.js';
import { config } from '../config.js';
import { PRODUCTS } from '../../src/data/products.js';

const SEED_COUPONS = [
  {
    code: 'SIRI10',
    description: '10% Heritage Welcome Discount',
    discount_type: 'percent',
    discount_value: 10,
    min_subtotal_inr: 0,
    max_discount_inr: 2500,
    usage_limit: 500,
  },
  {
    code: 'WEAVER15',
    description: '15% Festive Loom Offer on Orders ₹5,000+',
    discount_type: 'percent',
    discount_value: 15,
    min_subtotal_inr: 5000,
    max_discount_inr: 4000,
    usage_limit: 200,
  },
  {
    code: 'FIRST500',
    description: 'Flat ₹500 Off on Orders ₹3,500+',
    discount_type: 'flat',
    discount_value: 500,
    min_subtotal_inr: 3500,
    max_discount_inr: 500,
    usage_limit: 300,
  },
];

export async function seedDatabase() {
  await initDb();

  // 1. Seed admin user & demo customer (idempotent)
  const adminHash = await bcrypt.hash(config.adminSeed.password, 10);
  await query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'admin')
     ON CONFLICT (email) DO UPDATE
       SET role = 'admin', updated_at = NOW()`,
    [config.adminSeed.name, config.adminSeed.email.toLowerCase(), '+919848012345', adminHash]
  );

  const demoCustomerHash = await bcrypt.hash('Patron@2026', 10);
  const demoUserRes = await query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1, $2, $3, $4, 'customer')
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ['Ananya Reddy', 'ananya@example.com', '9848054321', demoCustomerHash]
  );

  const demoUserId = demoUserRes.rows[0]?.id;
  if (demoUserId) {
    const existingAddr = await query('SELECT id FROM addresses WHERE user_id = $1 LIMIT 1', [demoUserId]);
    if (existingAddr.rowCount === 0 && existingAddr.rows.length === 0) {
      await query(
        `INSERT INTO addresses (user_id, full_name, phone, address_line, city, state, pincode, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)`,
        [demoUserId, 'Ananya Reddy', '9848054321', 'Road No. 12, Banjara Hills', 'Hyderabad', 'Telangana', '500034']
      );
    }
  }

  // 2. Seed coupons (idempotent)
  for (const c of SEED_COUPONS) {
    await query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_subtotal_inr, max_discount_inr, usage_limit, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       ON CONFLICT (code) DO NOTHING`,
      [c.code, c.description, c.discount_type, c.discount_value, c.min_subtotal_inr, c.max_discount_inr, c.usage_limit]
    );
  }

  // 3. Seed products & multi-variant SKUs
  let seededProducts = 0;
  let seededVariants = 0;

  await withTransaction(async (tx) => {
    for (const p of PRODUCTS) {
      const prodRes = await tx.query(
        `INSERT INTO products (
           slug, name, category, category_label, description, highlights, images,
           color, color_hex, origin, care_instructions, badge, is_best_seller, is_new,
           rating, review_count, is_active
         )
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8,$9,$10,$11,$12,$13,$14,$15,$16,TRUE)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
        [
          p.id,
          p.name,
          p.category,
          p.categoryLabel,
          p.description,
          JSON.stringify(p.highlights || []),
          JSON.stringify(p.images || []),
          p.color,
          p.colorHex,
          p.origin,
          p.care,
          p.badge || null,
          Boolean(p.isBestSeller),
          Boolean(p.isNew),
          p.rating || 4.8,
          p.reviewCount || 12,
        ]
      );

      let productId = prodRes.rows[0]?.id;
      if (!productId) {
        const lookup = await tx.query('SELECT id FROM products WHERE slug = $1', [p.id]);
        productId = lookup.rows[0]?.id;
      } else {
        seededProducts++;
      }

      if (!productId) continue;

      // Default variant
      const defVar = await tx.query(
        `INSERT INTO product_variants (
           product_id, sku, fabric, length, weight, price_inr, original_price_inr, stock_qty, is_default
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE)
         ON CONFLICT (sku) DO NOTHING
         RETURNING id`,
        [productId, p.sku, p.fabric, p.length, p.weight || '500 g', p.price, p.originalPrice, p.stock]
      );
      if (defVar.rows[0]?.id) seededVariants++;

      // Optional alternate weave variant for sarees (e.g., With Fall & Pico Finishing)
      if (p.category === 'pochampally-ikkat' || p.category === 'cotton-sarees') {
        const altVar = await tx.query(
          `INSERT INTO product_variants (
             product_id, sku, fabric, length, weight, price_inr, original_price_inr, stock_qty, is_default
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,FALSE)
           ON CONFLICT (sku) DO NOTHING
           RETURNING id`,
          [
            productId,
            `${p.sku}-FP`,
            p.fabric,
            `${p.length} (Fall & Pico Done)`,
            p.weight || '500 g',
            p.price + 250,
            p.originalPrice + 250,
            Math.max(1, Math.min(p.stock, 3)),
          ]
        );
        if (altVar.rows[0]?.id) seededVariants++;
      }
    }
  });

  console.log(`[Seed] Complete — added ${seededProducts} new products, ${seededVariants} new variants`);
}

// Allow direct execution: `node server/db/seed.js`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDatabase()
    .then(async () => {
      await closeDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Seed] Failed:', err);
      await closeDb();
      process.exit(1);
    });
}
