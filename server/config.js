import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT || 4000),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL?.trim() || '',
  jwtSecret:
    process.env.JWT_SECRET?.trim() ||
    (isProd
      ? (() => {
          throw new Error('JWT_SECRET must be set in production');
        })()
      : 'siri_handlooms_dev_fallback_secret_change_me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminSeed: {
    name: process.env.ADMIN_NAME || 'Siri Studio Admin',
    email: process.env.ADMIN_EMAIL || 'admin@sirihandlooms.in',
    password: process.env.ADMIN_PASSWORD || 'SiriAdmin@2026',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID?.trim() || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET?.trim() || '',
    webhookSecret:
      process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
      'whsec_siri_local_dev_secret_98480',
    get isLiveConfigured() {
      return Boolean(this.keyId && this.keySecret);
    },
  },
  pricing: {
    freeShippingThresholdInr: Number(process.env.FREE_SHIPPING_THRESHOLD_INR || 1999),
    shippingFeeInr: Number(process.env.SHIPPING_FEE_INR || 99),
  },
  smtp: {
    host: process.env.SMTP_HOST?.trim() || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER?.trim() || '',
    pass: process.env.SMTP_PASS?.trim() || '',
    from: process.env.EMAIL_FROM || 'Siri Handlooms <care@sirihandlooms.in>',
    get isConfigured() {
      return Boolean(this.host && this.user && this.pass);
    },
  },
};
