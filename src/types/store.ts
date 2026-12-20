export type ProductSize = 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const ALL_SIZES: ProductSize[] = ['S', 'M', 'L', 'XL', 'XXL'];

export type ProductCategorySlug =
  | 't-shirts'
  | 'oversized-t-shirts'
  | 'hoodies'
  | 'jackets'
  | 'cargo-pants'
  | 'accessories';

export type VariantFilterToken =
  | 'none'
  | 'charcoal'
  | 'stone'
  | 'olive'
  | 'bone'
  | 'sand'
  | 'slate';

export interface ProductVariant {
  colorName: string;
  colorHex: string;
  images: string[];
  filterToken?: VariantFilterToken;
  stockBySize: Record<ProductSize, number>;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: ProductCategorySlug;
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
  sizes: ProductSize[];
  variants: ProductVariant[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: ProductCategorySlug;
  description: string;
  imageUrl: string;
  displayOrder: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  role: 'customer';
  wishlist: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string; // `${productId}__${colorName}__${size}`
  productId: string;
  name: string;
  slug: string;
  category: ProductCategorySlug;
  colorName: string;
  colorHex: string;
  filterToken?: VariantFilterToken;
  image: string;
  size: ProductSize;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  maxStock: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'RAZORPAY';

export type PaymentStatus =
  | 'cod_pending'
  | 'pending_verification'
  | 'verified'
  | 'failed'
  | 'refunded';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  colorName: string;
  colorHex: string;
  size: ProductSize;
  quantity: number;
  unitPrice: number;
  image: string;
}

export interface OrderRecord {
  orderId: string;
  userId: string;
  customerName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  verificationProof?: string;
  status: OrderStatus;
  trackingNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CouponRecord {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  active: boolean;
  usageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StorefrontSettings {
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
  updatedAt?: unknown;
}

export interface ReviewRecord {
  id: string;
  userId: string;
  authorName: string;
  city: string;
  rating: number;
  productName: string;
  comment: string;
  createdAt?: unknown;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt?: unknown;
}

export type AppPage =
  | 'home'
  | 'shop'
  | 'collections'
  | 'product'
  | 'checkout'
  | 'order-confirmation'
  | 'account'
  | 'wishlist'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'shipping'
  | 'returns'
  | 'admin';
