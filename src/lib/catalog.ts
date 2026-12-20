import type {
  CategoryItem,
  CouponRecord,
  Product,
  ProductSize,
  ReviewRecord,
  StorefrontSettings,
  VariantFilterToken,
} from '../types/store';

export const IMG_HERO = '/src/assets/images/hero_streetwear_campaign_1797680223609.jpg';
export const IMG_HOODIE_BLACK = '/src/assets/images/hoodie_obsidian_black_1797680221962.jpg';
export const IMG_HOODIE_STONE = '/src/assets/images/hoodie_stone_ash_1797680223567.jpg';
export const IMG_TEE_CHARCOAL = '/src/assets/images/oversized_tee_charcoal_1797680225185.jpg';
export const IMG_CARGO_SLATE = '/src/assets/images/cargo_pants_slate_1797680225742.jpg';
export const IMG_BOMBER_BLACK = '/src/assets/images/bomber_jacket_black_1797680224067.jpg';

export function computeTotalStock(variants: Product['variants']): number {
  return variants.reduce(
    (sum, variant) =>
      sum +
      Object.values(variant.stockBySize).reduce(
        (s, qty) => s + (Number.isFinite(qty) ? Math.max(0, qty) : 0),
        0,
      ),
    0,
  );
}

export function getDiscountPercent(originalPrice: number, sellingPrice: number): number {
  if (originalPrice <= 0 || sellingPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

export function getVariantFilterClass(token?: VariantFilterToken): string {
  switch (token) {
    case 'charcoal':
      return 'variant-filter-charcoal';
    case 'stone':
      return 'variant-filter-stone';
    case 'olive':
      return 'variant-filter-olive';
    case 'bone':
      return 'variant-filter-bone';
    case 'sand':
      return 'variant-filter-sand';
    case 'slate':
      return 'variant-filter-slate';
    default:
      return 'variant-filter-none';
  }
}

export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function stockMatrix(S: number, M: number, L: number, XL: number, XXL: number): Record<ProductSize, number> {
  return { S, M, L, XL, XXL };
}

export const INITIAL_SETTINGS: StorefrontSettings = {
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
};

export const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: 't-shirts',
    name: 'T-Shirts',
    slug: 't-shirts',
    description: 'Essential combed cotton crewnecks with tailored shoulder lines.',
    imageUrl: IMG_TEE_CHARCOAL,
    displayOrder: 1,
    active: true,
  },
  {
    id: 'oversized-t-shirts',
    name: 'Oversized T-Shirts',
    slug: 'oversized-t-shirts',
    description: '280gsm drop-shoulder boxy silhouettes built to hold form.',
    imageUrl: IMG_TEE_CHARCOAL,
    displayOrder: 2,
    active: true,
  },
  {
    id: 'hoodies',
    name: 'Hoodies',
    slug: 'hoodies',
    description: '500gsm heavyweight French terry with double-lined hoods.',
    imageUrl: IMG_HOODIE_BLACK,
    displayOrder: 3,
    active: true,
  },
  {
    id: 'jackets',
    name: 'Jackets',
    slug: 'jackets',
    description: 'Cropped architectural bombers and weather-ready outer shells.',
    imageUrl: IMG_BOMBER_BLACK,
    displayOrder: 4,
    active: true,
  },
  {
    id: 'cargo-pants',
    name: 'Cargo Pants',
    slug: 'cargo-pants',
    description: 'Wide-leg articulated utility trousers with gusseted pockets.',
    imageUrl: IMG_CARGO_SLATE,
    displayOrder: 5,
    active: true,
  },
  {
    id: 'accessories',
    name: 'Accessories',
    slug: 'accessories',
    description: 'Minimal headwear, crossbody utility packs, and everyday objects.',
    imageUrl: IMG_HOODIE_STONE,
    displayOrder: 6,
    active: true,
  },
];

export const INITIAL_COUPONS: CouponRecord[] = [
  {
    code: 'WELCOME10',
    description: '10% off your first MEN\'S WEAR order (up to ₹1,000).',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 1499,
    maxDiscount: 1000,
    active: true,
    usageCount: 0,
  },
  {
    code: 'DROP20',
    description: 'Flat ₹600 off orders above ₹4,499 from Archive Drop 04.',
    discountType: 'fixed',
    discountValue: 600,
    minOrderAmount: 4499,
    maxDiscount: 600,
    active: true,
    usageCount: 0,
  },
];

export const INITIAL_REVIEWS: ReviewRecord[] = [
  {
    id: 'rev-01',
    userId: 'seed-verified',
    authorName: 'Rohan Malhotra',
    city: 'Mumbai',
    rating: 5,
    productName: 'Monolith 500gsm Hoodie',
    comment: 'The hood actually holds its structure and the cropped boxy hem lands cleanly at the belt line. Easily competes with international luxury hoodies at triple the price.',
  },
  {
    id: 'rev-02',
    userId: 'seed-verified',
    authorName: 'Kabir Nair',
    city: 'Bengaluru',
    rating: 5,
    productName: 'Architectural Cargo Trouser',
    comment: 'Ordered graphite black in L. The knee pleats give serious drape over chunky sneakers without feeling sloppy. Zero loose threads out of the bag.',
  },
  {
    id: 'rev-03',
    userId: 'seed-verified',
    authorName: 'Siddharth Deshmukh',
    city: 'Pune',
    rating: 5,
    productName: 'Concrete Mock-Neck Oversized Tee',
    comment: 'That thick ribbed collar does not warp after five washes. Picked up both washed charcoal and bone white and they are now my weekly uniform.',
  },
];

const rawProducts: Omit<Product, 'totalStock' | 'discountPercent'>[] = [
  {
    id: 'monolith-500-hoodie',
    name: 'Monolith 500gsm Heavy Hoodie',
    slug: 'monolith-500-hoodie',
    category: 'hoodies',
    collection: 'Core Uniform',
    description: 'Engineered from custom-milled 500gsm brushed organic cotton fleece. Cut with an intentionally boxy torso, slightly cropped hem, and a structured double-layer hood without drawstrings for a clean architectural profile.',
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
      {
        colorName: 'Obsidian Black',
        colorHex: '#171717',
        images: [IMG_HOODIE_BLACK, IMG_HERO],
        filterToken: 'none',
        stockBySize: stockMatrix(8, 14, 18, 11, 5),
      },
      {
        colorName: 'Stone Ash',
        colorHex: '#9A9A96',
        images: [IMG_HOODIE_STONE, IMG_HOODIE_BLACK],
        filterToken: 'none',
        stockBySize: stockMatrix(5, 10, 12, 7, 2),
      },
      {
        colorName: 'Washed Olive',
        colorHex: '#505647',
        images: [IMG_HOODIE_STONE, IMG_HOODIE_BLACK],
        filterToken: 'olive',
        stockBySize: stockMatrix(3, 6, 4, 0, 2),
      },
    ],
  },
  {
    id: 'concrete-oversized-tee',
    name: 'Concrete Mock-Neck Oversized Tee',
    slug: 'concrete-oversized-tee',
    category: 'oversized-t-shirts',
    collection: 'Core Uniform',
    description: 'Heavyweight 280gsm dry-hand cotton jersey finished with a mineral enzyme wash that gives every seam a subtle faded edge. Anchored by a wide 2.8cm high-density ribbed mock collar.',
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
      {
        colorName: 'Washed Charcoal',
        colorHex: '#2F3032',
        images: [IMG_TEE_CHARCOAL, IMG_HERO],
        filterToken: 'none',
        stockBySize: stockMatrix(12, 22, 20, 14, 6),
      },
      {
        colorName: 'Bone White',
        colorHex: '#E8E6E0',
        images: [IMG_TEE_CHARCOAL, IMG_HERO],
        filterToken: 'bone',
        stockBySize: stockMatrix(9, 15, 11, 8, 4),
      },
      {
        colorName: 'Desert Sand',
        colorHex: '#C2B49F',
        images: [IMG_TEE_CHARCOAL, IMG_HERO],
        filterToken: 'sand',
        stockBySize: stockMatrix(4, 7, 9, 5, 0),
      },
    ],
  },
  {
    id: 'architectural-cargo-trouser',
    name: 'Architectural Cargo Trouser',
    slug: 'architectural-cargo-trouser',
    category: 'cargo-pants',
    collection: 'Archive Drop 04',
    description: 'Wide-leg utility trousers tailored from dense matte nylon-cotton twill with subtle water resistance. Features articulated knee pleats, gusseted bellows cargo pockets, and tonal drawstring waist adjustment.',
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
      {
        colorName: 'Graphite Black',
        colorHex: '#1F2022',
        images: [IMG_CARGO_SLATE, IMG_HERO],
        filterToken: 'none',
        stockBySize: stockMatrix(6, 13, 16, 10, 4),
      },
      {
        colorName: 'Slate Steel',
        colorHex: '#55606B',
        images: [IMG_CARGO_SLATE, IMG_HERO],
        filterToken: 'slate',
        stockBySize: stockMatrix(4, 8, 10, 6, 2),
      },
      {
        colorName: 'Tactical Stone',
        colorHex: '#A69E92',
        images: [IMG_CARGO_SLATE, IMG_HERO],
        filterToken: 'stone',
        stockBySize: stockMatrix(3, 5, 7, 4, 0),
      },
    ],
  },
  {
    id: 'apex-twill-bomber',
    name: 'Apex Cropped Twill Bomber',
    slug: 'apex-twill-bomber',
    category: 'jackets',
    collection: 'Archive Drop 04',
    description: 'Our signature outerwear silhouette. Crafted in matte heavyweight brushed cotton twill with a smooth satin lining, two-way brushed silver zipper, and clean angled welt pockets.',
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
      {
        colorName: 'Matte Onyx',
        colorHex: '#141414',
        images: [IMG_BOMBER_BLACK, IMG_HERO],
        filterToken: 'none',
        stockBySize: stockMatrix(4, 9, 10, 6, 2),
      },
      {
        colorName: 'Deep Charcoal',
        colorHex: '#3A3B3D',
        images: [IMG_BOMBER_BLACK, IMG_HERO],
        filterToken: 'charcoal',
        stockBySize: stockMatrix(2, 5, 6, 3, 1),
      },
    ],
  },
  {
    id: 'atelier-essential-tee',
    name: 'Atelier Heavy Crew T-Shirt',
    slug: 'atelier-essential-tee',
    category: 't-shirts',
    collection: 'Core Uniform',
    description: 'A refined everyday crewneck cut straighter through the body than our oversized block. Knitted from tightly spun 240gsm Supima-grade cotton for a crisp, opaque drape.',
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
      {
        colorName: 'Carbon Black',
        colorHex: '#232325',
        images: [IMG_TEE_CHARCOAL],
        filterToken: 'none',
        stockBySize: stockMatrix(14, 25, 22, 16, 8),
      },
      {
        colorName: 'Raw Stone',
        colorHex: '#BDB9B0',
        images: [IMG_TEE_CHARCOAL],
        filterToken: 'stone',
        stockBySize: stockMatrix(10, 18, 15, 9, 4),
      },
    ],
  },
  {
    id: 'drift-ash-pullover',
    name: 'Drift Fleece Relaxed Hoodie',
    slug: 'drift-ash-pullover',
    category: 'hoodies',
    collection: 'Noir Studio',
    description: 'Soft-brushed 460gsm loopwheel-inspired fleece built for year-round layering. Finished with tonal metal cord tips and reinforced kangaroo pocket bartacks.',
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
      {
        colorName: 'Heather Ash',
        colorHex: '#8E8E8B',
        images: [IMG_HOODIE_STONE, IMG_HOODIE_BLACK],
        filterToken: 'none',
        stockBySize: stockMatrix(7, 11, 14, 8, 3),
      },
      {
        colorName: 'Ink Black',
        colorHex: '#151515',
        images: [IMG_HOODIE_BLACK, IMG_HOODIE_STONE],
        filterToken: 'none',
        stockBySize: stockMatrix(6, 12, 9, 7, 4),
      },
    ],
  },
  {
    id: 'sector-parachute-cargo',
    name: 'Sector Wide Technical Cargo',
    slug: 'sector-parachute-cargo',
    category: 'cargo-pants',
    collection: 'Noir Studio',
    description: 'Ultra-light matte crinkle twill engineered for effortless movement. Equipped with concealed ankle toggle cords so you can shift between a wide straight cut and cinched cuff.',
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
      {
        colorName: 'Deep Olive',
        colorHex: '#484E3E',
        images: [IMG_CARGO_SLATE],
        filterToken: 'olive',
        stockBySize: stockMatrix(5, 9, 11, 6, 2),
      },
      {
        colorName: 'Phantom Black',
        colorHex: '#19191B',
        images: [IMG_CARGO_SLATE],
        filterToken: 'none',
        stockBySize: stockMatrix(8, 14, 15, 9, 5),
      },
    ],
  },
  {
    id: 'studio-capsule-set',
    name: 'Studio Monochrome Utility Jacket',
    slug: 'studio-capsule-set',
    category: 'jackets',
    collection: 'Noir Studio',
    description: 'Clean-lined overshirt jacket bridging formal tailoring and utilitarian streetwear. Cut with concealed placket seams, rib-knit cuffs, and dual interior welt pockets.',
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
      {
        colorName: 'Sandstone',
        colorHex: '#B6A895',
        images: [IMG_BOMBER_BLACK],
        filterToken: 'sand',
        stockBySize: stockMatrix(3, 6, 7, 4, 2),
      },
      {
        colorName: 'Obsidian',
        colorHex: '#121212',
        images: [IMG_BOMBER_BLACK],
        filterToken: 'none',
        stockBySize: stockMatrix(5, 8, 9, 5, 3),
      },
    ],
  },
];

export const INITIAL_PRODUCTS: Product[] = rawProducts.map((p) => ({
  ...p,
  totalStock: computeTotalStock(p.variants),
  discountPercent: getDiscountPercent(p.originalPrice, p.sellingPrice),
}));
