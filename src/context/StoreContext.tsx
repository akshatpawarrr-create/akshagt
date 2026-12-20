import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, getSessionToken, setSessionToken } from '../lib/api';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from '../lib/catalog';
import type {
  AppPage,
  CartItem,
  CategoryItem,
  CouponRecord,
  OrderRecord,
  Product,
  ProductCategorySlug,
  ProductSize,
  ReviewRecord,
  StorefrontSettings,
  UserProfile,
} from '../types/store';

const CART_STORAGE_KEY = 'mens_wear_cart_v1';
const WISHLIST_STORAGE_KEY = 'mens_wear_wishlist_v1';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'customer' | 'admin';
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  wishlist?: string[];
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  // Navigation
  page: AppPage;
  navigate: (nextPage: AppPage, options?: { productId?: string; category?: ProductCategorySlug | 'all'; collection?: string | 'all'; orderId?: string }) => void;
  selectedProductId: string | null;
  shopCategory: ProductCategorySlug | 'all';
  setShopCategory: (c: ProductCategorySlug | 'all') => void;
  shopCollection: string | 'all';
  setShopCollection: (col: string | 'all') => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  lastOrderId: string | null;
  lastOrder: OrderRecord | null;
  setLastOrder: (order: OrderRecord | null) => void;

  // Modals & Drawers
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (p: Product | null) => void;

  // Catalog & Settings
  products: Product[];
  categories: CategoryItem[];
  settings: StorefrontSettings;
  reviews: ReviewRecord[];
  catalogLoading: boolean;
  storageMode: 'github' | 'local';
  refreshCatalog: () => Promise<void>;

  // Auth & Profile
  user: AuthUser | null;
  authReady: boolean;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  loginWithEmail: (email: string, password: string) => Promise<AuthUser>;
  registerCustomer: (displayName: string, email: string, password: string) => Promise<AuthUser>;
  claimAdminAccount: (email: string, password: string) => Promise<AuthUser>;
  signOutUser: () => void;
  saveUserProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'address' | 'city' | 'state' | 'pinCode'>>) => Promise<void>;

  // Cart & Coupon
  cart: CartItem[];
  cartCount: number;
  subtotal: number;
  appliedCoupon: CouponRecord | null;
  discountAmount: number;
  shippingCharge: number;
  totalAmount: number;
  addToCart: (product: Product, colorName: string, size: ProductSize, qty: number, openDrawer?: boolean) => boolean;
  removeFromCart: (key: string) => void;
  updateCartQty: (key: string, qty: number) => void;
  updateCartVariant: (oldKey: string, newColorName: string, newSize: ProductSize) => void;
  clearCart: () => void;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;

  // Orders & Forms
  placeOrder: (payload: {
    customerName: string;
    mobile: string;
    email: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    paymentMethod: 'COD' | 'RAZORPAY';
    appOrderReceipt?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    verificationProof?: string;
  }) => Promise<OrderRecord>;
  fetchMyOrders: () => Promise<OrderRecord[]>;
  cancelMyOrder: (orderId: string) => Promise<void>;
  subscribeNewsletter: (email: string) => Promise<{ ok: boolean; message: string }>;
  submitInquiry: (payload: { name: string; email: string; subject: string; message: string }) => Promise<{ ok: boolean; message: string }>;
  submitReview: (payload: { authorName: string; city: string; rating: number; productName: string; comment: string }) => Promise<{ ok: boolean; message: string }>;

  // Toast
  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredWishlist(): string[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPage] = useState<AppPage>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [shopCategory, setShopCategory] = useState<ProductCategorySlug | 'all'>('all');
  const [shopCollection, setShopCollection] = useState<string | 'all'>('all');
  const [globalSearch, setGlobalSearch] = useState('');
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [settings, setSettings] = useState<StorefrontSettings>(INITIAL_SETTINGS);
  const [reviews, setReviews] = useState<ReviewRecord[]>(INITIAL_REVIEWS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<'github' | 'local'>('local');

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const [cart, setCart] = useState<CartItem[]>(loadStoredCart);
  const [wishlist, setWishlist] = useState<string[]>(loadStoredWishlist);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const isAdmin = user?.role === 'admin';

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist]);

  useEffect(() => {
    const product = selectedProductId ? products.find((p) => p.id === selectedProductId) : null;
    const titles: Record<AppPage, string> = {
      home: "MEN'S WEAR — Premium Streetwear & Fashion",
      shop: "Shop Collection — MEN'S WEAR",
      collections: "Collections — MEN'S WEAR",
      product: product ? `${product.name} — MEN'S WEAR` : "Product — MEN'S WEAR",
      checkout: "Checkout — MEN'S WEAR",
      'order-confirmation': "Order Confirmed — MEN'S WEAR",
      account: "My Account & Orders — MEN'S WEAR",
      wishlist: "Saved Wishlist — MEN'S WEAR",
      about: "About Us — MEN'S WEAR",
      contact: "Contact — MEN'S WEAR",
      privacy: "Privacy Policy — MEN'S WEAR",
      terms: "Terms & Conditions — MEN'S WEAR",
      shipping: "Shipping Policy — MEN'S WEAR",
      returns: "Return Policy — MEN'S WEAR",
      admin: "Admin Dashboard — MEN'S WEAR",
    };
    document.title = titles[page] || "MEN'S WEAR — Premium Streetwear & Fashion";
  }, [page, selectedProductId, products]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await apiRequest<{
        products: Product[];
        categories: CategoryItem[];
        settings: StorefrontSettings;
        reviews: ReviewRecord[];
        storageMode: 'github' | 'local';
      }>('/api/catalog', { auth: false });
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (data.settings) setSettings({ ...INITIAL_SETTINGS, ...data.settings });
      if (Array.isArray(data.reviews)) setReviews(data.reviews);
      if (data.storageMode) setStorageMode(data.storageMode);
    } catch (err) {
      console.warn('Could not load catalog from API:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const token = getSessionToken();
    if (!token) {
      setAuthReady(true);
      return;
    }
    void apiRequest<{ user: AuthUser }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        if (res.user.role === 'customer') {
          setUserProfile(res.user as unknown as UserProfile);
          if (Array.isArray(res.user.wishlist)) {
            setWishlist((prev) => Array.from(new Set([...(res.user.wishlist || []), ...prev])).slice(0, 50));
          }
        }
      })
      .catch(() => {
        setSessionToken(null);
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  const navigate = useCallback(
    (
      nextPage: AppPage,
      options?: {
        productId?: string;
        category?: ProductCategorySlug | 'all';
        collection?: string | 'all';
        orderId?: string;
      },
    ) => {
      if (options?.productId !== undefined) setSelectedProductId(options.productId);
      if (options?.category !== undefined) setShopCategory(options.category);
      if (options?.collection !== undefined) setShopCollection(options.collection);
      if (options?.orderId !== undefined) setLastOrderId(options.orderId);
      setPage(nextPage);
      setSearchOpen(false);
      setQuickViewProduct(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const hydrateSignedInUser = useCallback((token: string, nextUser: AuthUser) => {
    setSessionToken(token);
    setUser(nextUser);
    if (nextUser.role === 'customer') {
      setUserProfile(nextUser as unknown as UserProfile);
      if (Array.isArray(nextUser.wishlist)) {
        setWishlist((prev) => Array.from(new Set([...(nextUser.wishlist || []), ...prev])).slice(0, 50));
      }
    } else {
      setUserProfile(null);
    }
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      hydrateSignedInUser(res.token, res.user);
      showToast(`Signed in as ${res.user.displayName}`);
      return res.user;
    },
    [hydrateSignedInUser, showToast],
  );

  const registerCustomer = useCallback(
    async (displayName: string, email: string, password: string): Promise<AuthUser> => {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: { displayName, email, password },
        auth: false,
      });
      hydrateSignedInUser(res.token, res.user);
      showToast(`Account created. Welcome, ${res.user.displayName}.`);
      return res.user;
    },
    [hydrateSignedInUser, showToast],
  );

  const claimAdminAccount = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/admin-setup', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      hydrateSignedInUser(res.token, res.user);
      showToast('Administrator account claimed and secured.');
      return res.user;
    },
    [hydrateSignedInUser, showToast],
  );

  const signOutUser = useCallback(() => {
    setSessionToken(null);
    setUser(null);
    setUserProfile(null);
    showToast('Signed out successfully.', 'info');
    if (page === 'admin') {
      navigate('home');
    }
  }, [navigate, page, showToast]);

  const saveUserProfile = useCallback(
    async (
      updates: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'address' | 'city' | 'state' | 'pinCode'>>,
    ) => {
      if (!user) throw new Error('Please sign in first.');
      const res = await apiRequest<{ user?: UserProfile }>('/api/auth/profile', {
        method: 'PUT',
        body: updates,
      });
      if (res.user) {
        setUserProfile(res.user);
      } else {
        setUserProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      }
      showToast('Profile details saved.');
    },
    [showToast, user],
  );

  // Cart totals
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), [cart]);

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || !appliedCoupon.active) return 0;
    if (subtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.discountType === 'percentage') {
      const raw = (subtotal * appliedCoupon.discountValue) / 100;
      return Math.round(Math.min(raw, appliedCoupon.maxDiscount > 0 ? appliedCoupon.maxDiscount : raw));
    }
    return Math.round(Math.min(appliedCoupon.discountValue, subtotal));
  }, [appliedCoupon, subtotal]);

  const shippingCharge = useMemo(() => {
    if (cart.length === 0) return 0;
    const netSubtotal = Math.max(0, subtotal - discountAmount);
    return netSubtotal >= settings.freeShippingThreshold ? 0 : settings.flatShippingFee;
  }, [cart.length, discountAmount, settings.flatShippingFee, settings.freeShippingThreshold, subtotal]);

  const totalAmount = useMemo(
    () => Math.max(0, subtotal - discountAmount + shippingCharge),
    [discountAmount, shippingCharge, subtotal],
  );

  const addToCart = useCallback(
    (product: Product, colorName: string, size: ProductSize, qty: number, openDrawer = true): boolean => {
      const variant = product.variants.find((v) => v.colorName === colorName) || product.variants[0];
      if (!variant) return false;
      const available = Number(variant.stockBySize[size] ?? 0);
      if (available <= 0) {
        showToast(`${product.name} (${colorName} / ${size}) is out of stock.`, 'error');
        return false;
      }

      const key = `${product.id}__${variant.colorName}__${size}`;
      const existingItem = cart.find((item) => item.key === key);
      const nextQty = (existingItem?.quantity ?? 0) + qty;
      if (nextQty > available) {
        showToast(`Only ${available} unit${available === 1 ? '' : 's'} available in ${variant.colorName} / ${size}.`, 'error');
        return false;
      }

      setCart((prev) => {
        const found = prev.find((item) => item.key === key);
        if (found) {
          return prev.map((item) =>
            item.key === key
              ? {
                  ...item,
                  quantity: Math.min(available, item.quantity + qty),
                  maxStock: available,
                  unitPrice: product.sellingPrice,
                  originalPrice: product.originalPrice,
                }
              : item,
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            slug: product.slug,
            category: product.category,
            colorName: variant.colorName,
            colorHex: variant.colorHex,
            filterToken: variant.filterToken,
            image: variant.images[0] || '',
            size,
            quantity: Math.min(available, Math.max(1, qty)),
            unitPrice: product.sellingPrice,
            originalPrice: product.originalPrice,
            maxStock: available,
          },
        ];
      });

      showToast(`Added ${product.name} (${size}) to bag.`);
      if (openDrawer) setCartOpen(true);
      return true;
    },
    [cart, showToast],
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const updateCartQty = useCallback(
    (key: string, qty: number) => {
      setCart((prev) => {
        const target = prev.find((i) => i.key === key);
        if (!target) return prev;
        if (qty <= 0) return prev.filter((i) => i.key !== key);
        if (qty > target.maxStock) {
          showToast(`Maximum available stock is ${target.maxStock}.`, 'error');
          return prev.map((i) => (i.key === key ? { ...i, quantity: target.maxStock } : i));
        }
        return prev.map((i) => (i.key === key ? { ...i, quantity: qty } : i));
      });
    },
    [showToast],
  );

  const updateCartVariant = useCallback(
    (oldKey: string, newColorName: string, newSize: ProductSize) => {
      const target = cart.find((i) => i.key === oldKey);
      if (!target) return;
      const product = products.find((p) => p.id === target.productId);
      if (!product) return;
      const variant = product.variants.find((v) => v.colorName === newColorName);
      if (!variant) return;
      const maxStock = Number(variant.stockBySize[newSize] ?? 0);
      if (maxStock <= 0) {
        showToast(`${newColorName} / ${newSize} is currently out of stock.`, 'error');
        return;
      }

      const newKey = `${product.id}__${variant.colorName}__${newSize}`;
      setCart((prev) => {
        const filtered = prev.filter((i) => i.key !== oldKey);
        const dup = filtered.find((i) => i.key === newKey);
        if (dup) {
          return filtered.map((i) =>
            i.key === newKey ? { ...i, quantity: Math.min(maxStock, i.quantity + target.quantity), maxStock } : i,
          );
        }
        return [
          ...filtered,
          {
            ...target,
            key: newKey,
            colorName: variant.colorName,
            colorHex: variant.colorHex,
            filterToken: variant.filterToken,
            image: variant.images[0] || target.image,
            size: newSize,
            quantity: Math.min(maxStock, target.quantity),
            maxStock,
          },
        ];
      });
    },
    [cart, products, showToast],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const applyCouponCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const res = await apiRequest<{ coupon: CouponRecord }>('/api/coupons/validate', {
          method: 'POST',
          body: { code: rawCode, subtotal },
          auth: false,
        });
        setAppliedCoupon(res.coupon);
        return { ok: true, message: `Coupon ${res.coupon.code} applied.` };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Invalid coupon code.' };
      }
    },
    [subtotal],
  );

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlist.includes(productId);
      const next = exists ? wishlist.filter((id) => id !== productId) : [productId, ...wishlist].slice(0, 50);
      setWishlist(next);
      showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');

      if (user && user.role === 'customer') {
        try {
          await apiRequest('/api/auth/wishlist', { method: 'PUT', body: { wishlist: next } });
        } catch {
          // keep local optimistic state
        }
      }
    },
    [showToast, user, wishlist],
  );

  const placeOrder: StoreContextValue['placeOrder'] = useCallback(
    async (payload) => {
      if (!user) throw new Error('Please sign in to place your order.');
      if (cart.length === 0) throw new Error('Your shopping bag is empty.');

      const res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        body: {
          ...payload,
          couponCode: appliedCoupon?.code || '',
          items: cart.map((item) => ({
            productId: item.productId,
            colorName: item.colorName,
            size: item.size,
            quantity: item.quantity,
          })),
        },
      });

      setLastOrder(res.order);
      setLastOrderId(res.order.orderId);
      clearCart();
      await refreshCatalog(); // Reflect authoritative stock deductions immediately
      return res.order;
    },
    [appliedCoupon, cart, clearCart, refreshCatalog, user],
  );

  const fetchMyOrders = useCallback(async (): Promise<OrderRecord[]> => {
    if (!user) return [];
    const res = await apiRequest<{ orders: OrderRecord[] }>('/api/orders/my');
    return res.orders;
  }, [user]);

  const cancelMyOrder = useCallback(
    async (orderId: string) => {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST' });
      await refreshCatalog();
      showToast(`Order ${orderId} cancelled and inventory restored.`, 'info');
    },
    [refreshCatalog, showToast],
  );

  const subscribeNewsletter = useCallback(async (email: string) => {
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/newsletter', {
        method: 'POST',
        body: { email },
        auth: false,
      });
      return res;
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : 'Unable to subscribe right now.' };
    }
  }, []);

  const submitInquiry = useCallback(
    async (payload: { name: string; email: string; subject: string; message: string }) => {
      try {
        const res = await apiRequest<{ ok: boolean; message: string }>('/api/inquiries', {
          method: 'POST',
          body: payload,
          auth: false,
        });
        return res;
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Unable to send message.' };
      }
    },
    [],
  );

  const submitReview = useCallback(
    async (payload: { authorName: string; city: string; rating: number; productName: string; comment: string }) => {
      if (!user) return { ok: false, message: 'Please sign in to leave a verified review.' };
      try {
        await apiRequest('/api/reviews', { method: 'POST', body: payload });
        await refreshCatalog();
        return { ok: true, message: 'Thank you for sharing your review.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Could not save review.' };
      }
    },
    [refreshCatalog, user],
  );

  const value: StoreContextValue = {
    page,
    navigate,
    selectedProductId,
    shopCategory,
    setShopCategory,
    shopCollection,
    setShopCollection,
    globalSearch,
    setGlobalSearch,
    lastOrderId,
    lastOrder,
    setLastOrder,
    cartOpen,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    quickViewProduct,
    setQuickViewProduct,
    products,
    categories,
    settings,
    reviews,
    catalogLoading,
    storageMode,
    refreshCatalog,
    user,
    authReady,
    isAdmin,
    userProfile,
    loginWithEmail,
    registerCustomer,
    claimAdminAccount,
    signOutUser,
    saveUserProfile,
    cart,
    cartCount,
    subtotal,
    appliedCoupon,
    discountAmount,
    shippingCharge,
    totalAmount,
    addToCart,
    removeFromCart,
    updateCartQty,
    updateCartVariant,
    clearCart,
    applyCouponCode,
    removeCoupon,
    wishlist,
    toggleWishlist,
    placeOrder,
    fetchMyOrders,
    cancelMyOrder,
    subscribeNewsletter,
    submitInquiry,
    submitReview,
    toast,
    showToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
