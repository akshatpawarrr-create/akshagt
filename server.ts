import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  hashPassword,
  requireAdmin,
  requireAuth,
  signSessionToken,
  timingSafeStringEqual,
  verifyPassword,
  type AuthedRequest,
} from './server/auth.js';
import {
  computeTotalStock,
  createSeedDatabase,
  getDiscountPercent,
  getStorageStatus,
  mutateDb,
  readDb,
  type DbOrder,
  type DbProduct,
  type DbSize,
  type DbUser,
} from './server/githubDb.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const SERVER_SIGNING_SECRET =
  process.env.PAYMENT_PROOF_SECRET && process.env.PAYMENT_PROOF_SECRET.trim().length > 0
    ? process.env.PAYMENT_PROOF_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL?.trim() || 'akshatpawarrr@gmail.com').toLowerCase();

const ALLOWED_CATEGORIES = new Set([
  't-shirts',
  'oversized-t-shirts',
  'hoodies',
  'jackets',
  'cargo-pants',
  'accessories',
]);
const ALLOWED_ORDER_STATUSES = new Set([
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
]);
const ALLOWED_PAYMENT_STATUSES = new Set([
  'cod_pending',
  'pending_verification',
  'verified',
  'failed',
  'refunded',
]);
const ALLOWED_SIZES: DbSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  return {
    keyId,
    keySecret,
    configured: keyId.length > 0 && keySecret.length > 0,
  };
}

function timingSafeHexEqual(expectedHex: string, receivedHex: string): boolean {
  if (!/^[a-fA-F0-9]+$/.test(expectedHex) || !/^[a-fA-F0-9]+$/.test(receivedHex)) {
    return false;
  }
  const a = Buffer.from(expectedHex.toLowerCase(), 'hex');
  const b = Buffer.from(receivedHex.toLowerCase(), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function makeId(prefix: string): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function isValidEmail(email: string): boolean {
  return email.length >= 5 && email.length <= 160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

function sanitizeUrl(url: string): string {
  const clean = url.trim();
  if (!clean) return '';
  if (clean.startsWith('/') && !clean.startsWith('//')) return clean.slice(0, 600);
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return clean.slice(0, 600);
    }
  } catch {
    return '';
  }
  return '';
}

function publicUser(u: DbUser) {
  return {
    uid: u.uid,
    displayName: u.displayName,
    email: u.email,
    phone: u.phone || '',
    address: u.address || '',
    city: u.city || '',
    state: u.state || '',
    pinCode: u.pinCode || '',
    role: 'customer' as const,
    wishlist: u.wishlist || [],
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function verifyPaymentProof(
  appOrderId: string,
  razorpayOrderId: string,
  razorpayPaymentId: string,
  proof: string,
): boolean {
  if (!appOrderId || !razorpayOrderId || !razorpayPaymentId || !proof) return false;
  const expected = crypto
    .createHmac('sha256', SERVER_SIGNING_SECRET)
    .update(`${appOrderId}|${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, proof);
}

function restoreOrderStock(db: Awaited<ReturnType<typeof readDb>>, order: DbOrder) {
  for (const item of order.items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) continue;
    const variant = product.variants.find((v) => v.colorName === item.colorName);
    if (!variant) continue;
    variant.stockBySize[item.size] = Math.max(0, (Number(variant.stockBySize[item.size]) || 0) + item.quantity);
    product.totalStock = computeTotalStock(product.variants);
  }
}

function cleanProductInput(raw: Record<string, unknown>, existing?: DbProduct): DbProduct | { error: string } {
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '';
  if (name.length < 2) return { error: 'Product name must be at least 2 characters.' };

  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : 'hoodies';
  const category = (ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'hoodies') as DbProduct['category'];

  const originalPrice = Number(raw.originalPrice);
  const sellingPrice = Number(raw.sellingPrice);
  if (!Number.isFinite(originalPrice) || originalPrice < 0 || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
    return { error: 'Prices must be non-negative numbers.' };
  }

  const rawSizes = Array.isArray(raw.sizes) ? raw.sizes : ALLOWED_SIZES;
  const sizes = ALLOWED_SIZES.filter((s) => rawSizes.includes(s));
  if (sizes.length === 0) return { error: 'Select at least one size.' };

  const rawVariants = Array.isArray(raw.variants) ? raw.variants : [];
  if (rawVariants.length === 0 || rawVariants.length > 8) {
    return { error: 'Provide between 1 and 8 color variants.' };
  }

  const allowedTones = new Set(['none', 'charcoal', 'stone', 'olive', 'bone', 'sand', 'slate']);
  const variants = rawVariants.map((entry) => {
    const v = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const images = Array.isArray(v.images)
      ? v.images
          .map((u) => (typeof u === 'string' ? sanitizeUrl(u) : ''))
          .filter(Boolean)
          .slice(0, 8)
      : [];
    const rawStock = (v.stockBySize && typeof v.stockBySize === 'object'
      ? v.stockBySize
      : {}) as Record<string, unknown>;
    const tone = typeof v.filterToken === 'string' && allowedTones.has(v.filterToken) ? v.filterToken : 'none';
    const colorHex = typeof v.colorHex === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.colorHex.trim())
      ? v.colorHex.trim()
      : '#111111';
    return {
      colorName: (typeof v.colorName === 'string' ? v.colorName.trim().slice(0, 60) : '') || 'Default',
      colorHex,
      images,
      filterToken: tone as DbProduct['variants'][number]['filterToken'],
      stockBySize: {
        S: Math.max(0, Math.min(9999, Math.floor(Number(rawStock.S) || 0))),
        M: Math.max(0, Math.min(9999, Math.floor(Number(rawStock.M) || 0))),
        L: Math.max(0, Math.min(9999, Math.floor(Number(rawStock.L) || 0))),
        XL: Math.max(0, Math.min(9999, Math.floor(Number(rawStock.XL) || 0))),
        XXL: Math.max(0, Math.min(9999, Math.floor(Number(rawStock.XXL) || 0))),
      },
    };
  });

  if (variants.some((v) => v.images.length === 0)) {
    return { error: 'Each color variant must have at least one valid image URL.' };
  }

  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || makeId('item').toLowerCase();

  const rawId = typeof raw.id === 'string' ? raw.id.trim().replace(/[^a-zA-Z0-9_\-]/g, '-') : '';
  const id = existing?.id || (rawId.length >= 2 && rawId.length <= 100 ? rawId : `${slug}-${Date.now().toString(36).slice(-4)}`);
  const now = new Date().toISOString();

  return {
    id,
    name,
    slug,
    category,
    collection: (typeof raw.collection === 'string' ? raw.collection.trim().slice(0, 80) : '') || 'Core Uniform',
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 2000) : '',
    material: typeof raw.material === 'string' ? raw.material.trim().slice(0, 300) : '',
    fitNotes: typeof raw.fitNotes === 'string' ? raw.fitNotes.trim().slice(0, 300) : '',
    careInstructions: typeof raw.careInstructions === 'string' ? raw.careInstructions.trim().slice(0, 300) : '',
    originalPrice: Math.round(originalPrice),
    sellingPrice: Math.round(sellingPrice),
    discountPercent: getDiscountPercent(Math.round(originalPrice), Math.round(sellingPrice)),
    featured: Boolean(raw.featured),
    isNewArrival: Boolean(raw.isNewArrival),
    isTrending: Boolean(raw.isTrending),
    active: raw.active !== undefined ? Boolean(raw.active) : true,
    totalStock: computeTotalStock(variants),
    popularity: Math.max(0, Math.min(100000, Math.floor(Number(raw.popularity) || 0))),
    sizes,
    variants,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ---------------------------------------------------------------------------
  // Health & Public Storefront Catalog
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'mens-wear-api', database: getStorageStatus().provider });
  });

  app.get('/api/catalog', async (_req: Request, res: Response) => {
    try {
      const db = await readDb();
      res.json({
        products: db.products,
        categories: [...db.categories].sort((a, b) => a.displayOrder - b.displayOrder),
        settings: db.settings,
        reviews: [...db.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 24),
        storageMode: getStorageStatus().provider,
      });
    } catch (err) {
      console.error('GET /api/catalog failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Unable to load storefront catalog.' });
    }
  });

  app.post('/api/coupons/validate', async (req: Request, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
      const subtotal = Number(req.body?.subtotal) || 0;
      if (!/^[A-Z0-9_\-]{3,32}$/.test(code)) {
        return res.status(400).json({ error: 'Enter a valid coupon code.' });
      }
      const db = await readDb();
      const coupon = db.coupons.find((c) => c.code === code);
      if (!coupon || !coupon.active) {
        return res.status(404).json({ error: `Coupon "${code}" is invalid or expired.` });
      }
      if (subtotal < coupon.minOrderAmount) {
        return res.status(400).json({
          error: `Minimum order value for ${code} is ₹${coupon.minOrderAmount.toLocaleString('en-IN')}.`,
        });
      }
      return res.json({ coupon });
    } catch {
      return res.status(500).json({ error: 'Unable to validate coupon.' });
    }
  });

  app.post('/api/newsletter', async (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      await mutateDb((db) => {
        if (!db.newsletter.some((n) => n.email === email)) {
          db.newsletter.unshift({
            id: makeId('SUB'),
            email,
            createdAt: new Date().toISOString(),
          });
          db.newsletter = db.newsletter.slice(0, 2000);
        }
      }, `newsletter: add subscriber`);
      return res.json({ ok: true, message: 'Subscribed. Watch your inbox for early drop access.' });
    } catch {
      return res.status(500).json({ error: 'Unable to subscribe right now.' });
    }
  });

  app.post('/api/inquiries', async (req: Request, res: Response) => {
    try {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 120) : '';
      const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1500) : '';
      if (name.length < 2 || !isValidEmail(email) || subject.length < 2 || message.length < 6) {
        return res.status(400).json({ error: 'Please complete all contact form fields.' });
      }
      await mutateDb((db) => {
        db.inquiries.unshift({
          id: makeId('INQ'),
          name,
          email,
          subject,
          message,
          status: 'open',
          createdAt: new Date().toISOString(),
        });
      }, `inquiry: ${subject.slice(0, 40)}`);
      return res.json({ ok: true, message: 'Message sent. Our studio team will respond within 24 hours.' });
    } catch {
      return res.status(500).json({ error: 'Unable to send message right now.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Authentication (Customer & Admin — scrypt + in-memory Bearer token)
  // ---------------------------------------------------------------------------
  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      const db = await readDb();
      const envAdminConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
      const claimed = Boolean(db.adminCredentialHash);
      res.json({
        adminSetupRequired: !envAdminConfigured && !claimed,
        adminEmailHint: db.adminEmail || DEFAULT_ADMIN_EMAIL,
        envAdminConfigured,
      });
    } catch {
      res.status(500).json({ error: 'Unable to check auth status.' });
    }
  });

  // First-run admin claim endpoint (atomically locks once claimed or overridden by env var)
  app.post('/api/auth/admin-setup', async (req: Request, res: Response) => {
    try {
      const envAdminPassword = process.env.ADMIN_PASSWORD?.trim() || '';
      if (envAdminPassword.length > 0) {
        return res.status(409).json({
          error: 'Admin password is already managed by environment configuration (ADMIN_PASSWORD).',
        });
      }
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Enter a valid administrator email address.' });
      }
      if (password.length < 8 || password.length > 128) {
        return res.status(400).json({ error: 'Choose a password of at least 8 characters.' });
      }

      const result = await mutateDb((db) => {
        if (db.adminCredentialHash) {
          throw new HttpError(409, 'Admin account has already been claimed. Please sign in.');
        }
        db.adminEmail = email;
        db.adminCredentialHash = hashPassword(password);
        return { email };
      }, 'security: claim initial admin account');

      const token = signSessionToken({
        uid: 'admin-owner',
        email: result.email,
        role: 'admin',
        displayName: "MEN'S WEAR Admin",
      });
      return res.json({
        token,
        user: {
          uid: 'admin-owner',
          email: result.email,
          displayName: "MEN'S WEAR Admin",
          role: 'admin',
          wishlist: [],
        },
      });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error('admin-setup error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Unable to claim admin account right now.' });
    }
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 100) : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (displayName.length < 2) {
        return res.status(400).json({ error: 'Please enter your full name.' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      if (password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: 'Password must be at least 6 characters.' });
      }

      const user = await mutateDb((db) => {
        if (db.users.some((u) => u.email === email)) {
          throw new HttpError(409, 'An account with this email already exists. Please sign in.');
        }
        const now = new Date().toISOString();
        const created: DbUser = {
          uid: makeId('USR'),
          displayName,
          email,
          passwordHash: hashPassword(password),
          role: 'customer',
          wishlist: [],
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(created);
        return created;
      }, `user: register ${displayName.slice(0, 30)}`);

      const token = signSessionToken({
        uid: user.uid,
        email: user.email,
        role: 'customer',
        displayName: user.displayName,
      });
      return res.status(201).json({ token, user: publicUser(user) });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error('register error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Unable to create account right now.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!isValidEmail(email) || !password) {
        return res.status(400).json({ error: 'Enter both email and password.' });
      }

      const db = await readDb();
      const envAdminPassword = process.env.ADMIN_PASSWORD?.trim() || '';
      const adminEmail = (envAdminPassword ? DEFAULT_ADMIN_EMAIL : db.adminEmail || DEFAULT_ADMIN_EMAIL).toLowerCase();

      // Check Admin login first (env ADMIN_PASSWORD always overrides claimed fallback hash)
      if (email === adminEmail) {
        const isValidEnvAdmin = envAdminPassword.length > 0 && timingSafeStringEqual(password, envAdminPassword);
        const isValidClaimedAdmin =
          envAdminPassword.length === 0 &&
          Boolean(db.adminCredentialHash) &&
          verifyPassword(password, db.adminCredentialHash || '');

        if (isValidEnvAdmin || isValidClaimedAdmin) {
          const token = signSessionToken({
            uid: 'admin-owner',
            email: adminEmail,
            role: 'admin',
            displayName: "MEN'S WEAR Admin",
          });
          return res.json({
            token,
            user: {
              uid: 'admin-owner',
              email: adminEmail,
              displayName: "MEN'S WEAR Admin",
              role: 'admin',
              wishlist: [],
            },
          });
        }
      }

      const customer = db.users.find((u) => u.email === email);
      if (!customer || !verifyPassword(password, customer.passwordHash)) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = signSessionToken({
        uid: customer.uid,
        email: customer.email,
        role: 'customer',
        displayName: customer.displayName,
      });
      return res.json({ token, user: publicUser(customer) });
    } catch (err) {
      console.error('login error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const session = req.session!;
      if (session.role === 'admin') {
        return res.json({
          user: {
            uid: session.uid,
            email: session.email,
            displayName: session.displayName,
            role: 'admin',
            wishlist: [],
          },
        });
      }
      const db = await readDb();
      const user = db.users.find((u) => u.uid === session.uid);
      if (!user) return res.status(404).json({ error: 'User not found.' });
      return res.json({ user: publicUser(user) });
    } catch {
      return res.status(500).json({ error: 'Unable to fetch account.' });
    }
  });

  app.put('/api/auth/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const session = req.session!;
      if (session.role === 'admin') {
        return res.json({ ok: true });
      }
      const updated = await mutateDb((db) => {
        const user = db.users.find((u) => u.uid === session.uid);
        if (!user) return null;
        if (typeof req.body?.displayName === 'string' && req.body.displayName.trim().length >= 2) {
          user.displayName = req.body.displayName.trim().slice(0, 100);
        }
        if (typeof req.body?.phone === 'string') user.phone = req.body.phone.trim().slice(0, 20);
        if (typeof req.body?.address === 'string') user.address = req.body.address.trim().slice(0, 300);
        if (typeof req.body?.city === 'string') user.city = req.body.city.trim().slice(0, 80);
        if (typeof req.body?.state === 'string') user.state = req.body.state.trim().slice(0, 80);
        if (typeof req.body?.pinCode === 'string') user.pinCode = req.body.pinCode.trim().slice(0, 12);
        user.updatedAt = new Date().toISOString();
        return publicUser(user);
      }, `user: update profile`);

      if (!updated) return res.status(404).json({ error: 'User not found.' });
      return res.json({ user: updated });
    } catch {
      return res.status(500).json({ error: 'Unable to save profile.' });
    }
  });

  app.put('/api/auth/wishlist', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const session = req.session!;
      if (session.role === 'admin') return res.json({ wishlist: req.body?.wishlist || [] });
      const raw = Array.isArray(req.body?.wishlist) ? req.body.wishlist : [];
      const clean = raw
        .filter((x: unknown): x is string => typeof x === 'string' && /^[a-zA-Z0-9_\-]{1,128}$/.test(x))
        .slice(0, 50);

      await mutateDb((db) => {
        const user = db.users.find((u) => u.uid === session.uid);
        if (!user) return;
        user.wishlist = Array.from(new Set(clean));
        user.updatedAt = new Date().toISOString();
      }, `user: update wishlist`);
      return res.json({ wishlist: clean });
    } catch {
      return res.status(500).json({ error: 'Unable to sync wishlist.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Orders & Reviews (Authoritative server-side stock & price calculations)
  // ---------------------------------------------------------------------------
  app.post('/api/orders', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const session = req.session!;
      const body = (req.body || {}) as Record<string, unknown>;
      const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 100) : '';
      const mobile = typeof body.mobile === 'string' ? body.mobile.trim().slice(0, 20) : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const address = typeof body.address === 'string' ? body.address.trim().slice(0, 300) : '';
      const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '';
      const state = typeof body.state === 'string' ? body.state.trim().slice(0, 80) : '';
      const pinCode = typeof body.pinCode === 'string' ? body.pinCode.trim().slice(0, 12) : '';
      const paymentMethod = body.paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : 'COD';
      const couponCode = typeof body.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : '';
      const itemsInput = Array.isArray(body.items) ? body.items : [];

      if (
        customerName.length < 2 ||
        mobile.length < 8 ||
        !isValidEmail(email) ||
        address.length < 6 ||
        city.length < 2 ||
        state.length < 2 ||
        pinCode.length < 4
      ) {
        return res.status(400).json({ error: 'Please complete all delivery details accurately.' });
      }
      if (itemsInput.length === 0 || itemsInput.length > 25) {
        return res.status(400).json({ error: 'Your cart must contain between 1 and 25 items.' });
      }

      // If Razorpay online payment, verify server-issued HMAC payment proof before creating order
      let verifiedPayment = false;
      const razorpayOrderId = typeof body.razorpayOrderId === 'string' ? body.razorpayOrderId.trim() : '';
      const razorpayPaymentId = typeof body.razorpayPaymentId === 'string' ? body.razorpayPaymentId.trim() : '';
      const verificationProof = typeof body.verificationProof === 'string' ? body.verificationProof.trim() : '';
      const appOrderReceipt = typeof body.appOrderReceipt === 'string' ? body.appOrderReceipt.trim() : '';

      if (paymentMethod === 'RAZORPAY') {
        verifiedPayment = verifyPaymentProof(
          appOrderReceipt,
          razorpayOrderId,
          razorpayPaymentId,
          verificationProof,
        );
        if (!verifiedPayment) {
          return res.status(400).json({
            error: 'Payment verification proof is missing or invalid. Order was not created.',
          });
        }
      }

      const result = await mutateDb((db) => {
        // Validate all requested items before mutating any stock
        const pendingDeductions: Array<{
          product: DbProduct;
          variant: DbProduct['variants'][number];
          size: DbSize;
          quantity: number;
          liveStock: number;
        }> = [];
        const requestedByKey = new Map<string, number>();

        for (const rawItem of itemsInput) {
          const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<string, unknown>;
          const productId = typeof item.productId === 'string' ? item.productId : '';
          const colorName = typeof item.colorName === 'string' ? item.colorName : '';
          const size = (typeof item.size === 'string' ? item.size : '') as DbSize;
          const quantity = Math.floor(Number(item.quantity));

          if (!productId || !colorName || !ALLOWED_SIZES.includes(size) || !Number.isFinite(quantity) || quantity < 1) {
            throw new HttpError(400, 'Invalid cart item submitted.');
          }

          const product = db.products.find((p) => p.id === productId && p.active);
          if (!product) {
            throw new HttpError(400, 'One or more products are no longer available.');
          }

          const variant = product.variants.find((v) => v.colorName === colorName);
          if (!variant) {
            throw new HttpError(400, `Selected color "${colorName}" is unavailable for ${product.name}.`);
          }

          const key = `${product.id}::${variant.colorName}::${size}`;
          const cumulativeQty = (requestedByKey.get(key) || 0) + quantity;
          const liveStock = Number(variant.stockBySize[size] ?? 0);
          if (cumulativeQty > liveStock) {
            throw new HttpError(
              400,
              `${product.name} (${colorName} / ${size}) has only ${liveStock} left in stock.`,
            );
          }
          requestedByKey.set(key, cumulativeQty);
          pendingDeductions.push({ product, variant, size, quantity, liveStock });
        }

        const orderItems: DbOrder['items'] = [];
        let subtotal = 0;

        for (const entry of pendingDeductions) {
          const currentStock = Number(entry.variant.stockBySize[entry.size] ?? 0);
          entry.variant.stockBySize[entry.size] = Math.max(0, currentStock - entry.quantity);
          entry.product.totalStock = computeTotalStock(entry.product.variants);

          subtotal += entry.product.sellingPrice * entry.quantity;
          orderItems.push({
            productId: entry.product.id,
            name: entry.product.name,
            colorName: entry.variant.colorName,
            colorHex: entry.variant.colorHex,
            size: entry.size,
            quantity: entry.quantity,
            unitPrice: entry.product.sellingPrice,
            image: entry.variant.images[0] || '',
          });
        }

        let discountAmount = 0;
        let appliedCode: string | undefined;
        if (couponCode) {
          const coupon = db.coupons.find((c) => c.code === couponCode && c.active);
          if (coupon && subtotal >= coupon.minOrderAmount) {
            if (coupon.discountType === 'percentage') {
              const raw = (subtotal * coupon.discountValue) / 100;
              discountAmount = Math.round(Math.min(raw, coupon.maxDiscount > 0 ? coupon.maxDiscount : raw));
            } else {
              discountAmount = Math.round(Math.min(coupon.discountValue, subtotal));
            }
            coupon.usageCount += 1;
            appliedCode = coupon.code;
          }
        }

        const netSubtotal = Math.max(0, subtotal - discountAmount);
        const shippingCharge = netSubtotal >= db.settings.freeShippingThreshold ? 0 : db.settings.flatShippingFee;
        const totalAmount = Math.max(0, netSubtotal + shippingCharge);

        const now = new Date().toISOString();
        const orderId = makeId('MW');
        const order: DbOrder = {
          orderId,
          userId: session.uid,
          customerName,
          mobile,
          email,
          address,
          city,
          state,
          pinCode,
          items: orderItems,
          subtotal,
          discountAmount,
          ...(appliedCode ? { couponCode: appliedCode } : {}),
          shippingCharge,
          totalAmount,
          paymentMethod,
          paymentStatus: paymentMethod === 'COD' ? 'cod_pending' : 'verified',
          ...(verifiedPayment
            ? { razorpayOrderId, razorpayPaymentId, verificationProof }
            : {}),
          status: 'Pending',
          createdAt: now,
          updatedAt: now,
        };

        db.orders.unshift(order);

        // Save latest shipping details onto customer profile
        const customer = db.users.find((u) => u.uid === session.uid);
        if (customer) {
          customer.displayName = customerName;
          customer.phone = mobile;
          customer.address = address;
          customer.city = city;
          customer.state = state;
          customer.pinCode = pinCode;
          customer.updatedAt = now;
        }

        return { order };
      }, `order: create new ${paymentMethod} order`);

      return res.status(201).json({ order: result.order });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error('POST /api/orders error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Unable to save order right now.' });
    }
  });

  app.get('/api/orders/my', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const db = await readDb();
      const myOrders = db.orders.filter((o) => o.userId === req.session!.uid);
      return res.json({ orders: myOrders });
    } catch {
      return res.status(500).json({ error: 'Unable to load order history.' });
    }
  });

  app.post('/api/orders/:orderId/cancel', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const orderId = req.params.orderId;
      const result = await mutateDb((db) => {
        const order = db.orders.find((o) => o.orderId === orderId);
        if (!order) throw new HttpError(404, 'Order not found.');
        if (order.userId !== req.session!.uid && req.session!.role !== 'admin') {
          throw new HttpError(403, 'Not authorized to cancel this order.');
        }
        if (order.status !== 'Pending' && req.session!.role !== 'admin') {
          throw new HttpError(400, 'Only Pending orders can be cancelled.');
        }
        if (order.status !== 'Cancelled') {
          order.status = 'Cancelled';
          order.updatedAt = new Date().toISOString();
          restoreOrderStock(db, order);
        }
        return { order };
      }, `order: cancel ${orderId}`);

      return res.json({ order: result.order });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      return res.status(500).json({ error: 'Unable to cancel order.' });
    }
  });

  app.post('/api/reviews', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authorName =
        (typeof req.body?.authorName === 'string' ? req.body.authorName.trim().slice(0, 80) : '') ||
        req.session!.displayName;
      const city = typeof req.body?.city === 'string' ? req.body.city.trim().slice(0, 80) : 'India';
      const productName =
        typeof req.body?.productName === 'string' ? req.body.productName.trim().slice(0, 120) : "MEN'S WEAR";
      const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating) || 5)));
      const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim().slice(0, 600) : '';

      if (comment.length < 8) {
        return res.status(400).json({ error: 'Please write at least 8 characters for your review.' });
      }

      const review = await mutateDb((db) => {
        const entry = {
          id: makeId('REV'),
          userId: req.session!.uid,
          authorName,
          city,
          rating,
          productName,
          comment,
          createdAt: new Date().toISOString(),
        };
        db.reviews.unshift(entry);
        return entry;
      }, `review: add customer review`);

      return res.status(201).json({ review });
    } catch {
      return res.status(500).json({ error: 'Unable to save review.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Admin Routes (Strictly Protected by requireAdmin)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/dashboard', requireAdmin, async (_req: AuthedRequest, res: Response) => {
    try {
      const db = await readDb();
      res.json({
        storage: getStorageStatus(),
        products: db.products,
        orders: db.orders,
        coupons: db.coupons,
        customers: db.users.map(publicUser),
        inquiries: db.inquiries,
        newsletterCount: db.newsletter.length,
        settings: db.settings,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load admin dashboard data.' });
    }
  });

  app.post('/api/admin/reset-catalog', requireAdmin, async (_req: AuthedRequest, res: Response) => {
    try {
      const seed = createSeedDatabase();
      await mutateDb((db) => {
        db.products = seed.products;
        db.categories = seed.categories;
        db.coupons = seed.coupons;
        db.settings = seed.settings;
        db.reviews = seed.reviews;
      }, 'admin: restore starter catalog');
      return res.json({ ok: true });
    } catch (err) {
      console.error('reset-catalog error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Unable to initialize catalog.' });
    }
  });

  app.post('/api/admin/products', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const cleaned = cleanProductInput((req.body || {}) as Record<string, unknown>);
      if ('error' in cleaned) {
        return res.status(400).json({ error: cleaned.error });
      }
      const saved = await mutateDb((db) => {
        db.products.unshift(cleaned);
        return cleaned;
      }, `product: create ${cleaned.id}`);
      return res.status(201).json({ product: saved });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to save product.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const productId = req.params.id;
      const result = await mutateDb((db) => {
        const idx = db.products.findIndex((p) => p.id === productId);
        if (idx === -1) throw new HttpError(404, 'Product not found.');
        const cleaned = cleanProductInput((req.body || {}) as Record<string, unknown>, db.products[idx]);
        if ('error' in cleaned) throw new HttpError(400, cleaned.error);
        db.products[idx] = cleaned;
        return { product: cleaned };
      }, `product: update ${productId}`);

      return res.json({ product: result.product });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Unable to update product.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const productId = req.params.id;
      await mutateDb((db) => {
        db.products = db.products.filter((p) => p.id !== productId);
      }, `product: delete ${productId}`);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Unable to delete product.' });
    }
  });

  app.put('/api/admin/orders/:orderId', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const orderId = req.params.orderId;
      const result = await mutateDb((db) => {
        const order = db.orders.find((o) => o.orderId === orderId);
        if (!order) throw new HttpError(404, 'Order not found.');
        if (typeof req.body?.status === 'string' && ALLOWED_ORDER_STATUSES.has(req.body.status)) {
          const prevStatus = order.status;
          order.status = req.body.status as DbOrder['status'];
          if (prevStatus !== 'Cancelled' && order.status === 'Cancelled') {
            restoreOrderStock(db, order);
          }
        }
        if (typeof req.body?.paymentStatus === 'string' && ALLOWED_PAYMENT_STATUSES.has(req.body.paymentStatus)) {
          order.paymentStatus = req.body.paymentStatus as DbOrder['paymentStatus'];
        }
        if (typeof req.body?.trackingNote === 'string') {
          order.trackingNote = req.body.trackingNote.trim().slice(0, 300);
        }
        order.updatedAt = new Date().toISOString();
        return { order };
      }, `order: update ${orderId}`);

      return res.json({ order: result.order });
    } catch (err) {
      if (err instanceof HttpError) {
        return res.status(err.status).json({ error: err.message });
      }
      return res.status(500).json({ error: 'Unable to update order.' });
    }
  });

  app.post('/api/admin/coupons', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '') : '';
      if (code.length < 3 || code.length > 32) {
        return res.status(400).json({ error: 'Coupon code must be 3–32 alphanumeric characters.' });
      }
      const discountType = req.body?.discountType === 'fixed' ? 'fixed' : 'percentage';
      const discountValue = Number(req.body?.discountValue);
      if (!Number.isFinite(discountValue) || discountValue <= 0) {
        return res.status(400).json({ error: 'Discount value must be positive.' });
      }
      const now = new Date().toISOString();
      const coupon = {
        code,
        description:
          (typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 180) : '') ||
          `${discountValue}${discountType === 'percentage' ? '%' : ' INR'} discount`,
        discountType: discountType as 'percentage' | 'fixed',
        discountValue,
        minOrderAmount: Math.max(0, Number(req.body?.minOrderAmount) || 0),
        maxDiscount: Math.max(0, Number(req.body?.maxDiscount) || 0),
        active: req.body?.active !== undefined ? Boolean(req.body.active) : true,
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      await mutateDb((db) => {
        const idx = db.coupons.findIndex((c) => c.code === code);
        if (idx >= 0) db.coupons[idx] = { ...coupon, usageCount: db.coupons[idx].usageCount };
        else db.coupons.unshift(coupon);
      }, `coupon: upsert ${code}`);
      return res.status(201).json({ coupon });
    } catch {
      return res.status(500).json({ error: 'Unable to save coupon.' });
    }
  });

  app.put('/api/admin/coupons/:code', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const code = req.params.code.toUpperCase();
      await mutateDb((db) => {
        const c = db.coupons.find((x) => x.code === code);
        if (c && typeof req.body?.active === 'boolean') {
          c.active = req.body.active;
          c.updatedAt = new Date().toISOString();
        }
      }, `coupon: toggle ${code}`);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Unable to update coupon.' });
    }
  });

  app.delete('/api/admin/coupons/:code', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const code = req.params.code.toUpperCase();
      await mutateDb((db) => {
        db.coupons = db.coupons.filter((c) => c.code !== code);
      }, `coupon: delete ${code}`);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Unable to delete coupon.' });
    }
  });

  app.put('/api/admin/inquiries/:id', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const id = req.params.id;
      await mutateDb((db) => {
        const inq = db.inquiries.find((i) => i.id === id);
        if (inq) {
          inq.status = req.body?.status === 'resolved' ? 'resolved' : 'open';
        }
      }, `inquiry: update ${id}`);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Unable to update inquiry.' });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const updated = await mutateDb((db) => {
        db.settings = {
          announcementText:
            typeof body.announcementText === 'string'
              ? body.announcementText.trim().slice(0, 200)
              : db.settings.announcementText,
          announcementEnabled:
            typeof body.announcementEnabled === 'boolean'
              ? body.announcementEnabled
              : db.settings.announcementEnabled,
          heroHeadline:
            typeof body.heroHeadline === 'string'
              ? body.heroHeadline.trim().slice(0, 100)
              : db.settings.heroHeadline,
          heroSubheading:
            typeof body.heroSubheading === 'string'
              ? body.heroSubheading.trim().slice(0, 200)
              : db.settings.heroSubheading,
          heroImageUrl:
            typeof body.heroImageUrl === 'string'
              ? sanitizeUrl(body.heroImageUrl) || db.settings.heroImageUrl
              : db.settings.heroImageUrl,
          promoHeadline:
            typeof body.promoHeadline === 'string'
              ? body.promoHeadline.trim().slice(0, 120)
              : db.settings.promoHeadline,
          promoSubheading:
            typeof body.promoSubheading === 'string'
              ? body.promoSubheading.trim().slice(0, 240)
              : db.settings.promoSubheading,
          promoCode:
            typeof body.promoCode === 'string'
              ? body.promoCode.trim().toUpperCase().slice(0, 32)
              : db.settings.promoCode,
          freeShippingThreshold: Math.max(0, Number(body.freeShippingThreshold ?? db.settings.freeShippingThreshold)),
          flatShippingFee: Math.max(0, Number(body.flatShippingFee ?? db.settings.flatShippingFee)),
          supportEmail:
            typeof body.supportEmail === 'string'
              ? body.supportEmail.trim().slice(0, 160)
              : db.settings.supportEmail,
          whatsappNumber:
            typeof body.whatsappNumber === 'string'
              ? body.whatsappNumber.trim().slice(0, 24)
              : db.settings.whatsappNumber,
          instagramHandle:
            typeof body.instagramHandle === 'string'
              ? body.instagramHandle.trim().slice(0, 60)
              : db.settings.instagramHandle,
          updatedAt: new Date().toISOString(),
        };
        return db.settings;
      }, 'settings: update storefront banners & configuration');
      return res.json({ settings: updated });
    } catch {
      return res.status(500).json({ error: 'Unable to save settings.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Razorpay Payments (Test / Live with HMAC-SHA256 verification)
  // ---------------------------------------------------------------------------
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const creds = getRazorpayCredentials();
    res.json({
      razorpayConfigured: creds.configured,
      keyId: creds.configured ? creds.keyId : null,
      mode: creds.configured
        ? creds.keyId.startsWith('rzp_test_')
          ? 'test'
          : 'live'
        : 'unconfigured',
    });
  });

  app.post('/api/payments/razorpay/order', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const creds = getRazorpayCredentials();
      if (!creds.configured) {
        return res.status(503).json({
          error:
            'Razorpay test credentials are not configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings > Secrets to enable online payments, or complete your order using Cash on Delivery.',
          configured: false,
        });
      }

      const rawAmount = Number(req.body?.amountInr);
      const receipt = typeof req.body?.receipt === 'string' ? req.body.receipt.trim() : '';

      if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 10000000) {
        return res.status(400).json({ error: 'Invalid order amount.' });
      }
      if (!/^[a-zA-Z0-9_\-]{4,40}$/.test(receipt)) {
        return res.status(400).json({ error: 'Invalid order receipt identifier.' });
      }

      const amountPaise = Math.round(rawAmount * 100);
      const authHeader = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');

      const rpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
          payment_capture: 1,
        }),
      });

      const rpData = (await rpResponse.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        receipt?: string;
        error?: { description?: string };
      };

      if (!rpResponse.ok || !rpData.id) {
        return res.status(502).json({
          error: rpData.error?.description || 'Failed to create Razorpay order.',
        });
      }

      return res.json({
        orderId: rpData.id,
        amount: rpData.amount,
        currency: rpData.currency || 'INR',
        receipt: rpData.receipt || receipt,
        keyId: creds.keyId,
      });
    } catch (error) {
      console.error('Razorpay order creation failed:', error instanceof Error ? error.message : 'Unknown error');
      return res.status(500).json({ error: 'Unable to initiate payment right now.' });
    }
  });

  app.post('/api/payments/razorpay/verify', (req: Request, res: Response) => {
    try {
      const creds = getRazorpayCredentials();
      if (!creds.configured) {
        return res.status(503).json({
          verified: false,
          error: 'Razorpay credentials are not configured on the server.',
        });
      }

      const razorpayOrderId =
        typeof req.body?.razorpay_order_id === 'string' ? req.body.razorpay_order_id.trim() : '';
      const razorpayPaymentId =
        typeof req.body?.razorpay_payment_id === 'string' ? req.body.razorpay_payment_id.trim() : '';
      const razorpaySignature =
        typeof req.body?.razorpay_signature === 'string' ? req.body.razorpay_signature.trim() : '';
      const appOrderId =
        typeof req.body?.app_order_id === 'string' ? req.body.app_order_id.trim() : '';

      if (
        !/^order_[a-zA-Z0-9]+$/.test(razorpayOrderId) ||
        !/^pay_[a-zA-Z0-9]+$/.test(razorpayPaymentId) ||
        !/^[a-fA-F0-9]{64}$/.test(razorpaySignature) ||
        !/^[a-zA-Z0-9_\-]{4,64}$/.test(appOrderId)
      ) {
        return res.status(400).json({
          verified: false,
          error: 'Missing or invalid payment verification parameters.',
        });
      }

      const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
      const expectedSignature = crypto
        .createHmac('sha256', creds.keySecret)
        .update(payload)
        .digest('hex');

      const verified = timingSafeHexEqual(expectedSignature, razorpaySignature);
      if (!verified) {
        return res.status(400).json({
          verified: false,
          error: 'Payment signature verification failed. Order was not marked as paid.',
        });
      }

      const proof = crypto
        .createHmac('sha256', SERVER_SIGNING_SECRET)
        .update(`${appOrderId}|${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex');

      return res.json({
        verified: true,
        razorpayOrderId,
        razorpayPaymentId,
        verificationProof: proof,
        verifiedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Razorpay verification failed:', error instanceof Error ? error.message : 'Unknown error');
      return res.status(500).json({
        verified: false,
        error: 'Unable to verify payment signature.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite Middleware (Dev) or Static Assets (Production)
  // ---------------------------------------------------------------------------
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript');
      res.send(`
const sheetsMap = new Map();

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function injectQuery(url, queryToInject) {
  if (!url) return url;
  const [basePath, hash] = url.split('#');
  const sep = basePath.includes('?') ? '&' : '?';
  return basePath + sep + queryToInject + (hash ? '#' + hash : '');
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export class ErrorOverlay extends HTMLElement {}
`);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    const publicDir = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(__dirname, 'dist');

    app.use(express.static(publicDir, { index: false }));

    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      const indexFile = path.join(publicDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('Build output not found.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const status = getStorageStatus();
    console.log(`MEN'S WEAR server listening on http://localhost:${PORT} (DB: ${status.provider})`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
