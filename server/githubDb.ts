import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_DATA_DIR = path.resolve(__dirname, '..', 'data');
const LOCAL_DB_FILE = path.resolve(BASE_DATA_DIR, 'db.json');

// Strict boundary check ensuring local DB file stays inside BASE_DATA_DIR
function assertSafeLocalPath(target: string): void {
  const resolved = path.resolve(target);
  if (!resolved.startsWith(BASE_DATA_DIR + path.sep)) {
    throw new Error('Unsafe database file path rejected.');
  }
}

export type DbSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface DbProductVariant {
  colorName: string;
  colorHex: string;
  images: string[];
  filterToken?: 'none' | 'charcoal' | 'stone' | 'olive' | 'bone' | 'sand' | 'slate';
  stockBySize: Record<DbSize, number>;
}

export interface DbProduct {
  id: string;
  name: string;
  slug: string;
  category: 't-shirts' | 'oversized-t-shirts' | 'hoodies' | 'jackets' | 'cargo-pants' | 'accessories';
  collection: string;
  description: string;
  material: string;
  fitNotes: string;
  careInstructions: string;
  originalPrice: number;
  sellingPrice: number;
  discountPercent: number;
  featured: boolean;
  isNewArrival: boolean;
  isTrending: boolean;
  active: boolean;
  totalStock: number;
  popularity: number;
  sizes: DbSize[];
  variants: DbProductVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface DbCategory {
  id: string;
  name: string;
  slug: DbProduct['category'];
  description: string;
  imageUrl: string;
  displayOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DbUser {
  uid: string;
  displayName: string;
  email: string;
  passwordHash: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  role: 'customer';
  wishlist: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DbOrderItem {
  productId: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: DbSize;
  quantity: number;
  unitPrice: number;
  image: string;
}

export interface DbOrder {
  orderId: string;
  userId: string;
  customerName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  items: DbOrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingCharge: number;
  totalAmount: number;
  paymentMethod: 'COD' | 'RAZORPAY';
  paymentStatus: 'cod_pending' | 'pending_verification' | 'verified' | 'failed' | 'refunded';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  verificationProof?: string;
  status: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  trackingNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DbCoupon {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  active: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DbSettings {
  announcementText: string;
  announcementEnabled: boolean;
  heroHeadline: string;
  heroSubheading: string;
  heroImageUrl: string;
  promoHeadline: string;
  promoSubheading: string;
  promoCode: string;
  freeShippingThreshold: number;
  flatShippingFee: number;
  supportEmail: string;
  whatsappNumber: string;
  instagramHandle: string;
  updatedAt: string;
}

export interface DbReview {
  id: string;
  userId: string;
  authorName: string;
  city: string;
  rating: number;
  productName: string;
  comment: string;
  createdAt: string;
}

export interface DbNewsletter {
  id: string;
  email: string;
  createdAt: string;
}

export interface DbInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface DatabaseSchema {
  version: number;
  adminEmail: string | null;
  adminCredentialHash: string | null;
  products: DbProduct[];
  categories: DbCategory[];
  users: DbUser[];
  orders: DbOrder[];
  coupons: DbCoupon[];
  settings: DbSettings;
  reviews: DbReview[];
  newsletter: DbNewsletter[];
  inquiries: DbInquiry[];
}

export const IMG_HERO = '/src/assets/images/hero_streetwear_campaign_1797680223609.jpg';
export const IMG_HOODIE_BLACK = '/src/assets/images/hoodie_obsidian_black_1797680221962.jpg';
export const IMG_HOODIE_STONE = '/src/assets/images/hoodie_stone_ash_1797680223567.jpg';
export const IMG_TEE_CHARCOAL = '/src/assets/images/oversized_tee_charcoal_1797680225185.jpg';
export const IMG_CARGO_SLATE = '/src/assets/images/cargo_pants_slate_1797680225742.jpg';
export const IMG_BOMBER_BLACK = '/src/assets/images/bomber_jacket_black_1797680224067.jpg';

export function computeTotalStock(variants: DbProductVariant[]): number {
  return variants.reduce(
    (sum, v) =>
      sum +
      Object.values(v.stockBySize).reduce((s, n) => s + (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0), 0),
    0,
  );
}

export function getDiscountPercent(originalPrice: number, sellingPrice: number): number {
  if (originalPrice <= 0 || sellingPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
}

function stock(S: number, M: number, L: number, XL: number, XXL: number): Record<DbSize, number> {
  return { S, M, L, XL, XXL };
}

export function createSeedDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  const rawProducts: Omit<DbProduct, 'totalStock' | 'discountPercent' | 'createdAt' | 'updatedAt'>[] = [
    {
      id: 'monolith-500-hoodie',
      name: 'Monolith 500gsm Heavy Hoodie',
      slug: 'monolith-500-hoodie',
      category: 'hoodies',
      collection: 'Core Uniform',
      description:
        'Engineered from custom-milled 500gsm brushed organic cotton fleece. Cut with an intentionally boxy torso, slightly cropped hem, and a structured double-layer hood without drawstrings for a clean architectural profile.',
      material: '100% Combed Organic Cotton · 500 GSM Brushed Fleece',
      fitNotes: 'Boxy drop-shoulder fit. Take your true size for the intended drape, or size down for a closer silhouette.',
      careInstructions: 'Machine wash cold inside-out with similar colors. Reshape and dry flat in shade. Do not tumble dry.',
      originalPrice: 5499,
      sellingPrice: 3999,
      featured: true,
      isNewArrival: true,
      isTrending: true,
      active: true,
      popularity: 98,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Obsidian Black', colorHex: '#171717', images: [IMG_HOODIE_BLACK, IMG_HERO], filterToken: 'none', stockBySize: stock(8, 14, 18, 11, 5) },
        { colorName: 'Stone Ash', colorHex: '#9A9A96', images: [IMG_HOODIE_STONE, IMG_HOODIE_BLACK], filterToken: 'none', stockBySize: stock(5, 10, 12, 7, 2) },
        { colorName: 'Washed Olive', colorHex: '#505647', images: [IMG_HOODIE_STONE, IMG_HOODIE_BLACK], filterToken: 'olive', stockBySize: stock(3, 6, 4, 0, 2) },
      ],
    },
    {
      id: 'concrete-oversized-tee',
      name: 'Concrete Mock-Neck Oversized Tee',
      slug: 'concrete-oversized-tee',
      category: 'oversized-t-shirts',
      collection: 'Core Uniform',
      description:
        'Heavyweight 280gsm dry-hand cotton jersey finished with a mineral enzyme wash that gives every seam a subtle faded edge. Anchored by a wide 2.8cm high-density ribbed mock collar.',
      material: '100% Long-Staple Cotton · 280 GSM Heavy Jersey',
      fitNotes: 'Generously oversized through chest and sleeve. Elbow-grazing sleeve pitch.',
      careInstructions: 'Cold gentle wash. Wash dark colors separately. Iron inside out on low.',
      originalPrice: 2499,
      sellingPrice: 1799,
      featured: true,
      isNewArrival: true,
      isTrending: true,
      active: true,
      popularity: 95,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Washed Charcoal', colorHex: '#2F3032', images: [IMG_TEE_CHARCOAL, IMG_HERO], filterToken: 'none', stockBySize: stock(12, 22, 20, 14, 6) },
        { colorName: 'Bone White', colorHex: '#E8E6E0', images: [IMG_TEE_CHARCOAL, IMG_HERO], filterToken: 'bone', stockBySize: stock(9, 15, 11, 8, 4) },
        { colorName: 'Desert Sand', colorHex: '#C2B49F', images: [IMG_TEE_CHARCOAL, IMG_HERO], filterToken: 'sand', stockBySize: stock(4, 7, 9, 5, 0) },
      ],
    },
    {
      id: 'architectural-cargo-trouser',
      name: 'Architectural Cargo Trouser',
      slug: 'architectural-cargo-trouser',
      category: 'cargo-pants',
      collection: 'Archive Drop 04',
      description:
        'Wide-leg utility trousers tailored from dense matte nylon-cotton twill with subtle water resistance. Features articulated knee pleats, gusseted bellows cargo pockets, and tonal drawstring waist adjustment.',
      material: '62% Cotton / 38% Technical Nylon Twill · 260 GSM',
      fitNotes: 'Relaxed wide straight leg designed to stack cleanly over boots or low-top sneakers.',
      careInstructions: 'Cold delicate machine wash. Hang dry. Low steam to maintain crisp pleats.',
      originalPrice: 5999,
      sellingPrice: 4499,
      featured: true,
      isNewArrival: true,
      isTrending: true,
      active: true,
      popularity: 94,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Graphite Black', colorHex: '#1F2022', images: [IMG_CARGO_SLATE, IMG_HERO], filterToken: 'none', stockBySize: stock(6, 13, 16, 10, 4) },
        { colorName: 'Slate Steel', colorHex: '#55606B', images: [IMG_CARGO_SLATE, IMG_HERO], filterToken: 'slate', stockBySize: stock(4, 8, 10, 6, 2) },
        { colorName: 'Tactical Stone', colorHex: '#A69E92', images: [IMG_CARGO_SLATE, IMG_HERO], filterToken: 'stone', stockBySize: stock(3, 5, 7, 4, 0) },
      ],
    },
    {
      id: 'apex-twill-bomber',
      name: 'Apex Cropped Twill Bomber',
      slug: 'apex-twill-bomber',
      category: 'jackets',
      collection: 'Archive Drop 04',
      description:
        'Our signature outerwear silhouette. Crafted in matte heavyweight brushed cotton twill with a smooth satin lining, two-way brushed silver zipper, and clean angled welt pockets.',
      material: 'Shell: 100% Heavy Brushed Cotton Twill · Lining: 100% Cupro-feel Viscose',
      fitNotes: 'Slightly cropped boxy fit at the hip with broadened shoulder padding.',
      careInstructions: 'Professional dry clean recommended to preserve structure and hardware finish.',
      originalPrice: 8999,
      sellingPrice: 6999,
      featured: true,
      isNewArrival: true,
      isTrending: true,
      active: true,
      popularity: 92,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Matte Onyx', colorHex: '#141414', images: [IMG_BOMBER_BLACK, IMG_HERO], filterToken: 'none', stockBySize: stock(4, 9, 10, 6, 2) },
        { colorName: 'Deep Charcoal', colorHex: '#3A3B3D', images: [IMG_BOMBER_BLACK, IMG_HERO], filterToken: 'charcoal', stockBySize: stock(2, 5, 6, 3, 1) },
      ],
    },
    {
      id: 'atelier-essential-tee',
      name: 'Atelier Heavy Crew T-Shirt',
      slug: 'atelier-essential-tee',
      category: 't-shirts',
      collection: 'Core Uniform',
      description:
        'A refined everyday crewneck cut straighter through the body than our oversized block. Knitted from tightly spun 240gsm Supima-grade cotton for a crisp, opaque drape.',
      material: '100% Combed Ring-Spun Cotton · 240 GSM',
      fitNotes: 'Relaxed regular fit. True to size.',
      careInstructions: 'Machine wash cold. Lay flat or hang dry in shade.',
      originalPrice: 1999,
      sellingPrice: 1399,
      featured: false,
      isNewArrival: false,
      isTrending: true,
      active: true,
      popularity: 88,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Carbon Black', colorHex: '#232325', images: [IMG_TEE_CHARCOAL], filterToken: 'none', stockBySize: stock(14, 25, 22, 16, 8) },
        { colorName: 'Raw Stone', colorHex: '#BDB9B0', images: [IMG_TEE_CHARCOAL], filterToken: 'stone', stockBySize: stock(10, 18, 15, 9, 4) },
      ],
    },
    {
      id: 'drift-ash-pullover',
      name: 'Drift Fleece Relaxed Hoodie',
      slug: 'drift-ash-pullover',
      category: 'hoodies',
      collection: 'Noir Studio',
      description:
        'Soft-brushed 460gsm loopwheel-inspired fleece built for year-round layering. Finished with tonal metal cord tips and reinforced kangaroo pocket bartacks.',
      material: '90% Cotton / 10% Recycled Poly · 460 GSM',
      fitNotes: 'Relaxed streetwear fit with dropped armholes.',
      careInstructions: 'Wash cold inside-out. Do not bleach.',
      originalPrice: 4999,
      sellingPrice: 3499,
      featured: true,
      isNewArrival: true,
      isTrending: false,
      active: true,
      popularity: 84,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Heather Ash', colorHex: '#8E8E8B', images: [IMG_HOODIE_STONE, IMG_HOODIE_BLACK], filterToken: 'none', stockBySize: stock(7, 11, 14, 8, 3) },
        { colorName: 'Ink Black', colorHex: '#151515', images: [IMG_HOODIE_BLACK, IMG_HOODIE_STONE], filterToken: 'none', stockBySize: stock(6, 12, 9, 7, 4) },
      ],
    },
    {
      id: 'sector-parachute-cargo',
      name: 'Sector Wide Technical Cargo',
      slug: 'sector-parachute-cargo',
      category: 'cargo-pants',
      collection: 'Noir Studio',
      description:
        'Ultra-light matte crinkle twill engineered for effortless movement. Equipped with concealed ankle toggle cords so you can shift between a wide straight cut and cinched cuff.',
      material: '70% Nylon / 30% Cotton Ripstop · 195 GSM',
      fitNotes: 'Full wide-leg volume with adjustable drawcord waist.',
      careInstructions: 'Machine wash cold. Dries quickly on hanger.',
      originalPrice: 4799,
      sellingPrice: 3699,
      featured: false,
      isNewArrival: true,
      isTrending: false,
      active: true,
      popularity: 82,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Deep Olive', colorHex: '#484E3E', images: [IMG_CARGO_SLATE], filterToken: 'olive', stockBySize: stock(5, 9, 11, 6, 2) },
        { colorName: 'Phantom Black', colorHex: '#19191B', images: [IMG_CARGO_SLATE], filterToken: 'none', stockBySize: stock(8, 14, 15, 9, 5) },
      ],
    },
    {
      id: 'studio-capsule-set',
      name: 'Studio Monochrome Utility Jacket',
      slug: 'studio-capsule-set',
      category: 'jackets',
      collection: 'Noir Studio',
      description:
        'Clean-lined overshirt jacket bridging formal tailoring and utilitarian streetwear. Cut with concealed placket seams, rib-knit cuffs, and dual interior welt pockets.',
      material: '100% Double-Faced Cotton Gabardine · 320 GSM',
      fitNotes: 'Relaxed layering block designed to sit cleanly over heavyweight hoodies.',
      careInstructions: 'Dry clean or gentle cold spot clean.',
      originalPrice: 7499,
      sellingPrice: 5799,
      featured: true,
      isNewArrival: false,
      isTrending: true,
      active: true,
      popularity: 89,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      variants: [
        { colorName: 'Sandstone', colorHex: '#B6A895', images: [IMG_BOMBER_BLACK], filterToken: 'sand', stockBySize: stock(3, 6, 7, 4, 2) },
        { colorName: 'Obsidian', colorHex: '#121212', images: [IMG_BOMBER_BLACK], filterToken: 'none', stockBySize: stock(5, 8, 9, 5, 3) },
      ],
    },
  ];

  return {
    version: 1,
    adminEmail: null,
    adminCredentialHash: null,
    products: rawProducts.map((p) => ({
      ...p,
      totalStock: computeTotalStock(p.variants),
      discountPercent: getDiscountPercent(p.originalPrice, p.sellingPrice),
      createdAt: now,
      updatedAt: now,
    })),
    categories: [
      { id: 't-shirts', name: 'T-Shirts', slug: 't-shirts', description: 'Essential combed cotton crewnecks with tailored shoulder lines.', imageUrl: IMG_TEE_CHARCOAL, displayOrder: 1, active: true, createdAt: now, updatedAt: now },
      { id: 'oversized-t-shirts', name: 'Oversized T-Shirts', slug: 'oversized-t-shirts', description: '280gsm drop-shoulder boxy silhouettes built to hold form.', imageUrl: IMG_TEE_CHARCOAL, displayOrder: 2, active: true, createdAt: now, updatedAt: now },
      { id: 'hoodies', name: 'Hoodies', slug: 'hoodies', description: '500gsm heavyweight French terry with double-lined hoods.', imageUrl: IMG_HOODIE_BLACK, displayOrder: 3, active: true, createdAt: now, updatedAt: now },
      { id: 'jackets', name: 'Jackets', slug: 'jackets', description: 'Cropped architectural bombers and weather-ready outer shells.', imageUrl: IMG_BOMBER_BLACK, displayOrder: 4, active: true, createdAt: now, updatedAt: now },
      { id: 'cargo-pants', name: 'Cargo Pants', slug: 'cargo-pants', description: 'Wide-leg articulated utility trousers with gusseted pockets.', imageUrl: IMG_CARGO_SLATE, displayOrder: 5, active: true, createdAt: now, updatedAt: now },
      { id: 'accessories', name: 'Accessories', slug: 'accessories', description: 'Minimal headwear, crossbody utility packs, and everyday objects.', imageUrl: IMG_HOODIE_STONE, displayOrder: 6, active: true, createdAt: now, updatedAt: now },
    ],
    users: [],
    orders: [],
    coupons: [
      { code: 'WELCOME10', description: "10% off your first MEN'S WEAR order (up to ₹1,000).", discountType: 'percentage', discountValue: 10, minOrderAmount: 1499, maxDiscount: 1000, active: true, usageCount: 0, createdAt: now, updatedAt: now },
      { code: 'DROP20', description: 'Flat ₹600 off orders above ₹4,499 from Archive Drop 04.', discountType: 'fixed', discountValue: 600, minOrderAmount: 4499, maxDiscount: 600, active: true, usageCount: 0, createdAt: now, updatedAt: now },
    ],
    settings: {
      announcementText: 'Complimentary Express Shipping on orders above ₹2,999 · Use code WELCOME10 for 10% off your first drop',
      announcementEnabled: true,
      heroHeadline: 'DEFINE YOUR STYLE.',
      heroSubheading: 'Premium Streetwear. Made for Your Identity.',
      heroImageUrl: IMG_HERO,
      promoHeadline: 'Archive Drop 04 — Heavyweight Essentials',
      promoSubheading: '500gsm brushed French terry hoodies, boxy 280gsm tees, and tailored nylon-cotton cargos cut in limited studio runs.',
      promoCode: 'DROP20',
      freeShippingThreshold: 2999,
      flatShippingFee: 149,
      supportEmail: 'support@menswear-studio.com',
      whatsappNumber: '919820012345',
      instagramHandle: '@menswear.studio',
      updatedAt: now,
    },
    reviews: [
      { id: 'rev-01', userId: 'seed-verified', authorName: 'Rohan Malhotra', city: 'Mumbai', rating: 5, productName: 'Monolith 500gsm Hoodie', comment: 'The hood actually holds its structure and the cropped boxy hem lands cleanly at the belt line. Easily competes with international luxury hoodies at triple the price.', createdAt: now },
      { id: 'rev-02', userId: 'seed-verified', authorName: 'Kabir Nair', city: 'Bengaluru', rating: 5, productName: 'Architectural Cargo Trouser', comment: 'Ordered graphite black in L. The knee pleats give serious drape over chunky sneakers without feeling sloppy. Zero loose threads out of the bag.', createdAt: now },
      { id: 'rev-03', userId: 'seed-verified', authorName: 'Siddharth Deshmukh', city: 'Pune', rating: 5, productName: 'Concrete Mock-Neck Oversized Tee', comment: 'That thick ribbed collar does not warp after five washes. Picked up both washed charcoal and bone white and they are now my weekly uniform.', createdAt: now },
    ],
    newsletter: [],
    inquiries: [],
  };
}

export interface GitHubConfig {
  configured: boolean;
  token: string;
  repo: string;
  branch: string;
  filePath: string;
}

export function getGitHubConfig(): GitHubConfig {
  const token = process.env.GITHUB_TOKEN?.trim() || '';
  const repo = process.env.GITHUB_REPO?.trim() || '';
  const branch = process.env.GITHUB_BRANCH?.trim() || 'main';
  const rawPath = (process.env.GITHUB_DB_PATH?.trim() || 'database/mens-wear-db.json').replace(/^\/+/, '');
  const validRepo = /^[a-zA-Z0-9_.\-]+\/[a-zA-Z0-9_.\-]+$/.test(repo);
  const safePath =
    rawPath.length > 0 && !rawPath.includes('..') && /^[a-zA-Z0-9_.\-\/]+\.json$/i.test(rawPath)
      ? rawPath
      : 'database/mens-wear-db.json';

  return {
    configured: token.length > 0 && validRepo,
    token,
    repo,
    branch,
    filePath: safePath,
  };
}

let cachedDb: DatabaseSchema | null = null;
let cachedSha: string | null = null;
let lastLoadedAt = 0;
let lastSyncedToGitHubAt: string | null = null;
let lastSyncError: string | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

const CACHE_TTL_MS = 10_000;

async function githubFetch(url: string, init: RequestInit, token: string): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'mens-wear-storefront-db',
      ...(init.headers || {}),
    },
  });
}

async function readFromGitHub(cfg: GitHubConfig): Promise<{ data: DatabaseSchema; sha: string } | null> {
  const encodedPath = cfg.filePath.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}?ref=${encodeURIComponent(cfg.branch)}`;
  const resp = await githubFetch(url, { method: 'GET' }, cfg.token);

  if (resp.status === 404) {
    return null;
  }
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`GitHub DB read failed (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const body = (await resp.json()) as { content?: string; encoding?: string; sha?: string };
  if (!body.content || !body.sha) {
    throw new Error('GitHub DB returned an unexpected file payload.');
  }

  const jsonText = Buffer.from(body.content.replace(/\n/g, ''), 'base64').toString('utf8');
  const parsed = JSON.parse(jsonText) as DatabaseSchema;
  return { data: parsed, sha: body.sha };
}

async function writeToGitHub(cfg: GitHubConfig, data: DatabaseSchema, commitMessage: string, retry = true): Promise<string> {
  const encodedPath = cfg.filePath.split('/').map(encodeURIComponent).join('/');
  const url = `https://api.github.com/repos/${cfg.repo}/contents/${encodedPath}`;
  const contentBase64 = Buffer.from(JSON.stringify(data, null, 2), 'utf8').toString('base64');

  const payload: Record<string, string> = {
    message: commitMessage.slice(0, 120),
    content: contentBase64,
    branch: cfg.branch,
  };
  if (cachedSha) {
    payload.sha = cachedSha;
  }

  const resp = await githubFetch(
    url,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    cfg.token,
  );

  if (resp.status === 409 && retry) {
    const latest = await readFromGitHub(cfg);
    cachedSha = latest?.sha || null;
    return writeToGitHub(cfg, data, commitMessage, false);
  }

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`GitHub DB write failed (${resp.status}): ${errText.slice(0, 200)}`);
  }

  const resData = (await resp.json()) as { content?: { sha?: string } };
  const newSha = resData.content?.sha || '';
  lastSyncedToGitHubAt = new Date().toISOString();
  lastSyncError = null;
  return newSha;
}

function readFromLocal(): DatabaseSchema | null {
  assertSafeLocalPath(LOCAL_DB_FILE);
  if (!fs.existsSync(LOCAL_DB_FILE)) return null;
  try {
    const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    return null;
  }
}

function writeToLocal(data: DatabaseSchema): void {
  assertSafeLocalPath(LOCAL_DB_FILE);
  fs.mkdirSync(BASE_DATA_DIR, { recursive: true });
  const tmpFile = path.resolve(BASE_DATA_DIR, `db.${Date.now()}.tmp`);
  assertSafeLocalPath(tmpFile);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, LOCAL_DB_FILE);
}

export async function readDb(forceFresh = false): Promise<DatabaseSchema> {
  if (!forceFresh && cachedDb && Date.now() - lastLoadedAt < CACHE_TTL_MS) {
    return cachedDb;
  }

  const cfg = getGitHubConfig();
  if (cfg.configured) {
    try {
      const remote = await readFromGitHub(cfg);
      if (remote) {
        cachedDb = remote.data;
        cachedSha = remote.sha;
        lastLoadedAt = Date.now();
        lastSyncError = null;
        return cachedDb;
      }

      // First boot with a new empty GitHub repo — seed and commit the initial JSON file
      const seed = readFromLocal() || createSeedDatabase();
      const sha = await writeToGitHub(cfg, seed, "chore(db): initialize MEN'S WEAR database");
      cachedDb = seed;
      cachedSha = sha;
      lastLoadedAt = Date.now();
      return seed;
    } catch (err) {
      lastSyncError = err instanceof Error ? err.message : 'GitHub sync failed';
      console.error('GitHub database read error, falling back to local cache:', lastSyncError);
    }
  }

  const local = readFromLocal();
  if (local) {
    cachedDb = local;
    lastLoadedAt = Date.now();
    return local;
  }

  const seed = createSeedDatabase();
  writeToLocal(seed);
  cachedDb = seed;
  lastLoadedAt = Date.now();
  return seed;
}

export function mutateDb<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>,
  commitMessage: string,
): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = await readDb(true);
    const clone: DatabaseSchema = JSON.parse(JSON.stringify(db));
    const result = await mutator(clone);

    const cfg = getGitHubConfig();
    if (cfg.configured) {
      const newSha = await writeToGitHub(cfg, clone, commitMessage);
      cachedSha = newSha;
    }
    writeToLocal(clone);
    cachedDb = clone;
    lastLoadedAt = Date.now();
    return result;
  });

  writeQueue = run.catch(() => undefined);
  return run;
}

export function getStorageStatus() {
  const cfg = getGitHubConfig();
  return {
    provider: cfg.configured ? ('github' as const) : ('local' as const),
    githubConfigured: cfg.configured,
    repo: cfg.configured ? cfg.repo : null,
    branch: cfg.branch,
    filePath: cfg.filePath,
    lastSyncedAt: lastSyncedToGitHubAt,
    lastError: lastSyncError,
  };
}
