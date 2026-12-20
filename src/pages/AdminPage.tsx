import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  Package,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/catalog';
import { ProductEditorModal } from '../components/admin/ProductEditorModal';
import { SmartImage } from '../components/SmartImage';
import type {
  ContactInquiry,
  CouponRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  StorefrontSettings,
  UserProfile,
} from '../types/store';

type AdminTab = 'overview' | 'products' | 'orders' | 'coupons' | 'customers' | 'settings';

interface StorageStatus {
  provider: 'github' | 'local';
  githubConfigured: boolean;
  repo: string | null;
  branch: string;
  filePath: string;
  lastSyncedAt: string | null;
  lastError: string | null;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'cod_pending',
  'pending_verification',
  'verified',
  'failed',
  'refunded',
];

export const AdminPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    loginWithEmail,
    claimAdminAccount,
    products,
    settings,
    refreshCatalog,
    showToast,
    navigate,
  } = useStore();

  const [authStatus, setAuthStatus] = useState<{
    adminSetupRequired: boolean;
    adminEmailHint: string;
    envAdminConfigured: boolean;
  } | null>(null);
  const [adminEmailInput, setAdminEmailInput] = useState('akshatpawarrr@gmail.com');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [newsletterCount, setNewsletterCount] = useState(0);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [productSearch, setProductSearch] = useState('');

  // Coupon form
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'percentage' | 'fixed'>('percentage');
  const [newValue, setNewValue] = useState(10);
  const [newMinOrder, setNewMinOrder] = useState(1499);
  const [newMaxDiscount, setNewMaxDiscount] = useState(1000);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<StorefrontSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    void apiRequest<{
      adminSetupRequired: boolean;
      adminEmailHint: string;
      envAdminConfigured: boolean;
    }>('/api/auth/status', { auth: false })
      .then((res) => {
        setAuthStatus(res);
        setAdminEmailInput(res.adminEmailHint || 'akshatpawarrr@gmail.com');
      })
      .catch(() => null);
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdmin(true);
    try {
      const data = await apiRequest<{
        storage: StorageStatus;
        products: Product[];
        orders: OrderRecord[];
        coupons: CouponRecord[];
        customers: UserProfile[];
        inquiries: ContactInquiry[];
        newsletterCount: number;
      }>('/api/admin/dashboard');

      setStorage(data.storage);
      setOrders(data.orders);
      setCoupons(data.coupons);
      setCustomers(data.customers);
      setInquiries(data.inquiries);
      setNewsletterCount(data.newsletterCount);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authStatus?.adminSetupRequired) {
        await claimAdminAccount(adminEmailInput, adminPasswordInput);
        setAuthStatus((prev) => (prev ? { ...prev, adminSetupRequired: false } : prev));
      } else {
        const loggedIn = await loginWithEmail(adminEmailInput, adminPasswordInput);
        if (loggedIn.role !== 'admin') {
          setAuthError('This account does not have administrator permissions.');
        }
      }
      setAdminPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = activeOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    return {
      totalSales,
      totalOrders: orders.length,
      totalProducts: products.length,
      totalCustomers: customers.length,
      pendingOrders,
    };
  }, [customers.length, orders, products.length]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.collection.toLowerCase().includes(q),
    );
  }, [productSearch, products]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.mobile.toLowerCase().includes(q)
      );
    });
  }, [orderSearch, orderStatusFilter, orders]);

  const handleSaveProduct = async (product: Product) => {
    const exists = products.some((p) => p.id === product.id);
    if (exists) {
      await apiRequest(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PUT',
        body: product,
      });
    } else {
      await apiRequest('/api/admin/products', { method: 'POST', body: product });
    }
    await Promise.all([refreshCatalog(), loadAdminData()]);
    showToast(`Saved "${product.name}". Storefront updated.`);
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(product.id)}`, { method: 'DELETE' });
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast(`Deleted "${product.name}".`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus; trackingNote?: string },
  ) => {
    try {
      const res = await apiRequest<{ order: OrderRecord }>(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'PUT',
        body: patch,
      });
      setOrders((prev) => prev.map((o) => (o.orderId === orderId ? res.order : o)));
      setSelectedOrder((prev) => (prev && prev.orderId === orderId ? res.order : prev));
      await refreshCatalog();
      showToast(`Order ${orderId} updated.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update order.', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: {
          code: newCode,
          description: newDesc,
          discountType: newType,
          discountValue: newValue,
          minOrderAmount: newMinOrder,
          maxDiscount: newMaxDiscount,
        },
      });
      setNewCode('');
      setNewDesc('');
      await loadAdminData();
      showToast(`Coupon ${newCode.toUpperCase()} saved.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save coupon.', 'error');
    }
  };

  const handleToggleCoupon = async (coupon: CouponRecord) => {
    try {
      await apiRequest(`/api/admin/coupons/${encodeURIComponent(coupon.code)}`, {
        method: 'PUT',
        body: { active: !coupon.active },
      });
      await loadAdminData();
      showToast(`Coupon ${coupon.code} ${coupon.active ? 'paused' : 'activated'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update coupon.', 'error');
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    try {
      await apiRequest(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' });
      await loadAdminData();
      showToast(`Coupon ${code} deleted.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete coupon.', 'error');
    }
  };

  const handleResolveInquiry = async (inq: ContactInquiry) => {
    try {
      await apiRequest(`/api/admin/inquiries/${encodeURIComponent(inq.id)}`, {
        method: 'PUT',
        body: { status: inq.status === 'open' ? 'resolved' : 'open' },
      });
      await loadAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update inquiry.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await apiRequest('/api/admin/settings', { method: 'PUT', body: settingsDraft });
      await Promise.all([refreshCatalog(), loadAdminData()]);
      showToast('Storefront settings saved and live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authReady) {
    return (
      <main className="max-w-xl mx-auto px-6 py-24 text-center text-sm text-[#666663]">
        Verifying administrator access...
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="bg-[#F7F7F5] min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-[#E5E5E2] p-8 space-y-6">
          <div className="text-center space-y-2">
            <ShieldAlert className="w-9 h-9 mx-auto text-[#111111]" strokeWidth={1.5} />
            <h1 className="font-display text-3xl font-bold text-[#111111]">
              {authStatus?.adminSetupRequired ? 'Set Up Admin Account' : 'Admin Portal'}
            </h1>
            <p className="text-xs text-[#666663] leading-relaxed">
              {authStatus?.adminSetupRequired
                ? 'First-run setup: claim your administrator email and password. Once saved, setup locks automatically. Setting ADMIN_PASSWORD in Secrets always overrides this password.'
                : 'Sign in with your administrator email and password to manage products, inventory, orders, coupons, and GitHub database sync.'}
            </p>
          </div>

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Admin Email</span>
              <input
                type="email"
                required
                value={adminEmailInput}
                onChange={(e) => setAdminEmailInput(e.target.value)}
                className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">
                {authStatus?.adminSetupRequired ? 'Choose Strong Password (min 8 chars)' : 'Admin Password'}
              </span>
              <input
                type="password"
                required
                minLength={authStatus?.adminSetupRequired ? 8 : 1}
                value={adminPasswordInput}
                onChange={(e) => setAdminPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
              />
            </label>

            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-12 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase cursor-pointer disabled:opacity-50"
            >
              {authBusy
                ? 'Please wait...'
                : authStatus?.adminSetupRequired
                  ? 'Claim Admin Access'
                  : 'Sign In to Admin'}
            </button>
          </form>

          {user && !isAdmin && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="text-xs underline text-[#666663] cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  const tabs: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: 'Overview', icon: <Database className="w-4 h-4" /> },
    { key: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { key: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { key: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { key: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { key: 'settings', label: 'Settings & Banners', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <main className="bg-[#F7F7F5] min-h-[82vh] py-8 lg:py-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E2] pb-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Store Management</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111111]">
              Admin Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className="h-10 px-4 border border-[#E5E5E2] bg-white text-xs font-semibold text-[#111111] hover:border-[#111111] cursor-pointer"
            >
              {loadingAdmin ? 'Refreshing...' : 'Refresh Data'}
            </button>
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              className="h-10 px-5 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          </div>
        </div>

        {/* GitHub Database Connection Status */}
        {storage && (
          <div className="bg-white border border-[#E5E5E2] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
                Database: {storage.provider === 'github' ? `GitHub Repository (${storage.repo})` : 'Local JSON Fallback (Preview Active)'}
              </p>
              {storage.provider === 'github' ? (
                <p className="text-xs text-[#666663]">
                  Syncing <code className="font-mono">{storage.filePath}</code> on branch <code className="font-mono">{storage.branch}</code>
                  {storage.lastSyncedAt ? ` · Last committed ${new Date(storage.lastSyncedAt).toLocaleTimeString()}` : ''}
                </p>
              ) : (
                <p className="text-xs text-[#666663]">
                  All changes persist immediately in local <code className="font-mono">data/db.json</code>. To store everything permanently in a free private GitHub repo, add <code className="font-mono">GITHUB_TOKEN</code> and <code className="font-mono">GITHUB_REPO</code> (format <code className="font-mono">owner/repo</code>) in Settings &rarr; Secrets and restart.
                </p>
              )}
              {storage.lastError && (
                <p className="text-xs text-red-700 pt-0.5">Last sync warning: {storage.lastError}</p>
              )}
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`h-10 px-4 text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                tab === t.key
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#666663] border-[#E5E5E2] hover:text-[#111111]'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Sales', value: formatINR(metrics.totalSales) },
                { label: 'Total Orders', value: String(metrics.totalOrders) },
                { label: 'Pending Orders', value: String(metrics.pendingOrders) },
                { label: 'Products', value: String(metrics.totalProducts) },
                { label: 'Customers', value: String(metrics.totalCustomers) },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E5E5E2] p-5 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#666663]">{kpi.label}</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#111111]">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E5E5E2] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E5E2] flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#111111]">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  View All Orders
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="p-8 text-sm text-[#666663] text-center">No customer orders recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F7F7F5] text-[11px] uppercase tracking-wider text-[#666663] border-b border-[#E5E5E2]">
                      <tr>
                        <th className="py-3 px-6">Order ID</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-6 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E2]">
                      {orders.slice(0, 6).map((o) => (
                        <tr key={o.orderId} className="hover:bg-[#FAFAFA]">
                          <td className="py-3 px-6 font-mono text-xs font-semibold">
                            <button type="button" onClick={() => setSelectedOrder(o)} className="hover:underline cursor-pointer">
                              {o.orderId}
                            </button>
                          </td>
                          <td className="py-3 px-4">{o.customerName}</td>
                          <td className="py-3 px-4 text-xs text-[#666663]">{o.paymentMethod}</td>
                          <td className="py-3 px-4 text-xs font-semibold">{o.status}</td>
                          <td className="py-3 px-6 text-right font-mono tabular-nums font-semibold">
                            {formatINR(o.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <div className="bg-white border border-[#E5E5E2]">
            <div className="p-4 border-b border-[#E5E5E2] flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#8E8E88] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search catalog..."
                  className="w-full h-9 pl-9 pr-3 border border-[#E5E5E2] text-sm"
                />
              </div>
              <span className="text-xs text-[#666663] font-mono tabular-nums">{filteredProducts.length} items</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F7F5] text-[11px] uppercase tracking-wider text-[#666663] border-b border-[#E5E5E2]">
                  <tr>
                    <th className="py-3 px-5">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Colors</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Flags</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E2]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAFAFA]">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-13 bg-[#F1F1EF] shrink-0 overflow-hidden">
                            <SmartImage
                              src={p.variants[0]?.images[0] || ''}
                              alt={p.name}
                              filterToken={p.variants[0]?.filterToken}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-[#111111]">{p.name}</p>
                            <p className="text-xs text-[#666663]">{p.collection}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs capitalize text-[#666663]">{p.category.replace(/-/g, ' ')}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          {p.variants.map((v) => (
                            <span
                              key={v.colorName}
                              title={v.colorName}
                              className="w-3.5 h-3.5 rounded-full border border-black/20"
                              style={{ backgroundColor: v.colorHex }}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs">
                        <div className="font-semibold text-[#111111]">{formatINR(p.sellingPrice)}</div>
                        <div className="text-[#8E8E88] line-through">{formatINR(p.originalPrice)}</div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs">{p.totalStock}</td>
                      <td className="py-3 px-4 text-[11px] text-[#666663]">
                        {[p.active ? 'Live' : 'Hidden', p.featured ? 'Featured' : '', p.isNewArrival ? 'New' : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-2 text-[#111111] hover:bg-[#E5E5E2] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p)}
                          aria-label={`Delete ${p.name}`}
                          className="p-2 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="bg-white border border-[#E5E5E2]">
            <div className="p-4 border-b border-[#E5E5E2] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-64">
                  <Search className="w-4 h-4 text-[#8E8E88] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Order ID, name, mobile..."
                    className="w-full h-9 pl-9 pr-3 border border-[#E5E5E2] text-sm"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as OrderStatus | 'all')}
                  className="h-9 px-3 border border-[#E5E5E2] bg-white text-sm"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#666663]">{filteredOrders.length} orders</span>
            </div>

            {filteredOrders.length === 0 ? (
              <p className="p-10 text-center text-sm text-[#666663]">No matching orders found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F7F5] text-[11px] uppercase tracking-wider text-[#666663] border-b border-[#E5E5E2]">
                    <tr>
                      <th className="py-3 px-5">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Order Status</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E5E2]">
                    {filteredOrders.map((o) => (
                      <tr key={o.orderId} className="hover:bg-[#FAFAFA]">
                        <td className="py-3 px-5 font-mono text-xs font-semibold">{o.orderId}</td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#111111]">{o.customerName}</div>
                          <div className="text-xs text-[#666663]">{o.mobile}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#666663]">{o.items.length} line(s)</td>
                        <td className="py-3 px-4 text-xs">
                          <div className="font-medium text-[#111111]">{o.paymentMethod}</div>
                          <div className="text-[#666663]">{o.paymentStatus.replace(/_/g, ' ')}</div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={o.status}
                            onChange={(e) =>
                              void handleUpdateOrder(o.orderId, { status: e.target.value as OrderStatus })
                            }
                            className="h-8 px-2 border border-[#E5E5E2] bg-white text-xs font-medium"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                          {formatINR(o.totalAmount)}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="text-xs font-semibold underline cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* COUPONS */}
        {tab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form onSubmit={handleCreateCoupon} className="lg:col-span-4 bg-white border border-[#E5E5E2] p-6 space-y-4 h-fit">
              <h2 className="font-display text-xl font-bold text-[#111111]">Create Coupon</h2>
              <input
                type="text"
                required
                placeholder="CODE (e.g. WINTER15)"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono uppercase"
              />
              <input
                type="text"
                placeholder="Short description"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as 'percentage' | 'fixed')}
                  className="h-10 px-3 border border-[#E5E5E2] bg-white text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (INR)</option>
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={newValue}
                  onChange={(e) => setNewValue(Number(e.target.value))}
                  className="h-10 px-3 border border-[#E5E5E2] text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span>Min Order (INR)</span>
                  <input
                    type="number"
                    min={0}
                    value={newMinOrder}
                    onChange={(e) => setNewMinOrder(Number(e.target.value))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span>Max Discount</span>
                  <input
                    type="number"
                    min={0}
                    value={newMaxDiscount}
                    onChange={(e) => setNewMaxDiscount(Number(e.target.value))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full h-10 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Save Coupon
              </button>
            </form>

            <div className="lg:col-span-8 bg-white border border-[#E5E5E2] divide-y divide-[#E5E5E2]">
              {coupons.length === 0 ? (
                <p className="p-8 text-sm text-[#666663] text-center">No coupons saved yet.</p>
              ) : (
                coupons.map((c) => (
                  <div key={c.code} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono font-bold text-[#111111]">{c.code}</p>
                      <p className="text-xs text-[#666663]">{c.description}</p>
                      <p className="text-xs font-mono text-[#111111]">
                        {c.discountType === 'percentage' ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`}
                        {' · '}Min {formatINR(c.minOrderAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleCoupon(c)}
                        className={`h-8 px-3 border text-xs font-semibold cursor-pointer ${
                          c.active ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5E5E2] text-[#666663]'
                        }`}
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCoupon(c.code)}
                        className="p-2 text-red-700 hover:bg-red-50 cursor-pointer"
                        aria-label={`Delete ${c.code}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* CUSTOMERS & INQUIRIES */}
        {tab === 'customers' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#E5E5E2]">
              <div className="px-6 py-4 border-b border-[#E5E5E2] flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#111111]">Registered Customers</h2>
                <span className="text-xs text-[#666663] font-mono tabular-nums">
                  {customers.length} accounts &middot; {newsletterCount} newsletter subscribers
                </span>
              </div>
              {customers.length === 0 ? (
                <p className="p-8 text-sm text-[#666663] text-center">No customer profiles registered yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F7F7F5] text-[11px] uppercase tracking-wider text-[#666663] border-b border-[#E5E5E2]">
                      <tr>
                        <th className="py-3 px-6">Name</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Mobile</th>
                        <th className="py-3 px-6">City</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E5E2]">
                      {customers.map((c) => (
                        <tr key={c.uid}>
                          <td className="py-3 px-6 font-medium text-[#111111]">{c.displayName}</td>
                          <td className="py-3 px-4 text-xs text-[#666663]">{c.email}</td>
                          <td className="py-3 px-4 text-xs text-[#666663]">{c.phone || '—'}</td>
                          <td className="py-3 px-6 text-xs text-[#666663]">{c.city || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E5E5E2]">
              <div className="px-6 py-4 border-b border-[#E5E5E2]">
                <h2 className="font-display text-xl font-bold text-[#111111]">Contact Inquiries</h2>
              </div>
              {inquiries.length === 0 ? (
                <p className="p-8 text-sm text-[#666663] text-center">No messages received yet.</p>
              ) : (
                <div className="divide-y divide-[#E5E5E2]">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#111111]">
                          {inq.subject} <span className="text-xs font-normal text-[#666663]">&middot; {inq.name} ({inq.email})</span>
                        </p>
                        <p className="text-sm text-[#444440]">{inq.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleResolveInquiry(inq)}
                        className={`h-8 px-3 border text-xs font-semibold shrink-0 cursor-pointer ${
                          inq.status === 'resolved'
                            ? 'border-[#E5E5E2] text-[#666663]'
                            : 'bg-[#111111] text-white border-[#111111]'
                        }`}
                      >
                        {inq.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SETTINGS & BANNERS */}
        {tab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="bg-white border border-[#E5E5E2] p-6 sm:p-8 max-w-3xl space-y-6">
            <h2 className="font-display text-2xl font-bold text-[#111111]">Storefront &amp; Promotional Banners</h2>

            <div className="space-y-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.announcementEnabled}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, announcementEnabled: e.target.checked }))
                  }
                  className="accent-[#111111]"
                />
                Show top announcement bar
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#111111]">Announcement Bar Text</span>
                <input
                  type="text"
                  required
                  value={settingsDraft.announcementText}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, announcementText: e.target.value }))}
                  className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Hero Headline</span>
                  <input
                    type="text"
                    required
                    value={settingsDraft.heroHeadline}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, heroHeadline: e.target.value }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Hero Subheading</span>
                  <input
                    type="text"
                    required
                    value={settingsDraft.heroSubheading}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, heroSubheading: e.target.value }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#111111]">Hero Banner Image URL</span>
                <input
                  type="text"
                  value={settingsDraft.heroImageUrl}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, heroImageUrl: e.target.value }))}
                  className="w-full h-10 px-3 border border-[#E5E5E2] text-xs font-mono"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E5E2]">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Promo Banner Headline</span>
                  <input
                    type="text"
                    value={settingsDraft.promoHeadline}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, promoHeadline: e.target.value }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Promo Coupon Code</span>
                  <input
                    type="text"
                    value={settingsDraft.promoCode}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, promoCode: e.target.value.toUpperCase() }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono uppercase"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#111111]">Promo Banner Subheading</span>
                <textarea
                  rows={2}
                  value={settingsDraft.promoSubheading}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, promoSubheading: e.target.value }))}
                  className="w-full p-3 border border-[#E5E5E2] text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#E5E5E2]">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Free Shipping Threshold (INR)</span>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.freeShippingThreshold}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, freeShippingThreshold: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Flat Shipping Fee (INR)</span>
                  <input
                    type="number"
                    min={0}
                    value={settingsDraft.flatShippingFee}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, flatShippingFee: Number(e.target.value) }))
                    }
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Support Email</span>
                  <input
                    type="email"
                    value={settingsDraft.supportEmail}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, supportEmail: e.target.value }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">WhatsApp Number</span>
                  <input
                    type="text"
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, whatsappNumber: e.target.value }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111111]">Instagram Handle</span>
                  <input
                    type="text"
                    value={settingsDraft.instagramHandle}
                    onChange={(e) => setSettingsDraft((s) => ({ ...s, instagramHandle: e.target.value }))}
                    className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="h-11 px-8 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
            >
              {savingSettings ? 'Saving...' : 'Save & Publish Live'}
            </button>
          </form>
        )}
      </div>

      {/* Product Editor Modal */}
      {editingProduct !== undefined && (
        <ProductEditorModal
          initial={editingProduct}
          onClose={() => setEditingProduct(undefined)}
          onSave={handleSaveProduct}
        />
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/55" onClick={() => setSelectedOrder(null)} />
          <div className="relative bg-white border border-[#E5E5E2] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-[#E5E5E2] pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#666663]">Order Details</p>
                <h2 className="font-mono text-xl font-bold text-[#111111]">{selectedOrder.orderId}</h2>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1.5 hover:bg-[#F4F4F2] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#666663]">Customer</p>
                <p className="font-semibold text-[#111111]">{selectedOrder.customerName}</p>
                <p className="text-[#444440]">{selectedOrder.address}</p>
                <p className="text-[#444440]">{selectedOrder.city}, {selectedOrder.state} — {selectedOrder.pinCode}</p>
                <p className="text-xs text-[#666663]">{selectedOrder.mobile} &middot; {selectedOrder.email}</p>
              </div>
              <div className="space-y-3">
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#666663]">Order Status</span>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) =>
                      void handleUpdateOrder(selectedOrder.orderId, { status: e.target.value as OrderStatus })
                    }
                    className="w-full h-9 px-2 border border-[#E5E5E2] bg-white text-xs font-medium"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#666663]">Payment Status</span>
                  <select
                    value={selectedOrder.paymentStatus}
                    onChange={(e) =>
                      void handleUpdateOrder(selectedOrder.orderId, { paymentStatus: e.target.value as PaymentStatus })
                    }
                    className="w-full h-9 px-2 border border-[#E5E5E2] bg-white text-xs font-medium"
                  >
                    {PAYMENT_STATUSES.map((pst) => (
                      <option key={pst} value={pst}>{pst.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="divide-y divide-[#E5E5E2] border-y border-[#E5E5E2]">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-[#111111]">{item.name}</p>
                    <p className="text-xs text-[#666663]">{item.colorName} &middot; Size {item.size} &middot; Qty {item.quantity}</p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold">{formatINR(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-between text-base font-semibold">
              <span>Order Total ({selectedOrder.paymentMethod})</span>
              <span className="font-mono tabular-nums">{formatINR(selectedOrder.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
