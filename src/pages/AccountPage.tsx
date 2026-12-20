import React, { useEffect, useState } from 'react';
import { LogOut, Package, ShieldCheck, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from '../components/SmartImage';
import type { OrderRecord } from '../types/store';

export const AccountPage: React.FC = () => {
  const {
    user,
    authReady,
    isAdmin,
    userProfile,
    loginWithEmail,
    registerCustomer,
    signOutUser,
    saveUserProfile,
    fetchMyOrders,
    cancelMyOrder,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [tab, setTab] = useState<'orders' | 'profile'>('orders');

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setAddress(userProfile.address || '');
      setCity(userProfile.city || '');
      setStateName(userProfile.state || '');
      setPinCode(userProfile.pinCode || '');
    }
  }, [userProfile]);

  const loadOrders = async () => {
    if (!user) return;
    setLoadingOrders(true);
    try {
      const data = await fetchMyOrders();
      setOrders(data);
    } catch {
      showToast('Could not load order history right now.', 'error');
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (authReady && user) {
      void loadOrders();
    }
  }, [authReady, user?.uid]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        const loggedIn = await loginWithEmail(authEmail, authPassword);
        if (loggedIn.role === 'admin') {
          navigate('admin');
        }
      } else {
        await registerCustomer(authName, authEmail, authPassword);
      }
      setAuthPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveUserProfile({ displayName, phone, address, city, state: stateName, pinCode });
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (orderId: string) => {
    try {
      await cancelMyOrder(orderId);
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel this order.', 'error');
    }
  };

  if (!authReady) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-24 text-center text-sm text-[#666663]">
        Loading account...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="bg-[#F7F7F5] min-h-[75vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-[#E5E5E2] p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-2">
            <User className="w-8 h-8 mx-auto text-[#111111]" strokeWidth={1.5} />
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111111]">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </h1>
            <p className="text-xs text-[#666663]">
              Track orders, manage saved addresses, and access your wishlist.
            </p>
          </div>

          <div className="grid grid-cols-2 border border-[#E5E5E2]">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`h-10 text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                authMode === 'login' ? 'bg-[#111111] text-white' : 'text-[#666663]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`h-10 text-xs font-semibold uppercase tracking-wider cursor-pointer ${
                authMode === 'register' ? 'bg-[#111111] text-white' : 'text-[#666663]'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#111111]">Full Name</span>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                />
              </label>
            )}
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Email Address</span>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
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
              className="w-full h-12 bg-[#111111] text-white text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#2A2A28] disabled:opacity-50 cursor-pointer"
            >
              {authBusy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-[11px] text-[#8E8E88]">
            Store administrator? Open the{' '}
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="underline text-[#111111] cursor-pointer"
            >
              Admin Portal
            </button>
            .
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-white min-h-[75vh] py-10 lg:py-14">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E5E2] pb-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.2em] text-[#666663]">
              {isAdmin ? 'Administrator Account' : 'Customer Account'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#111111]">
              {userProfile?.displayName || user.displayName}
            </h1>
            <p className="text-xs text-[#666663]">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="h-10 px-4 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={signOutUser}
              className="h-10 px-4 border border-[#E5E5E2] text-xs font-semibold text-[#111111] inline-flex items-center gap-2 hover:border-[#111111] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        <div className="flex gap-6 border-b border-[#E5E5E2]">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'orders' ? 'border-[#111111] text-[#111111]' : 'border-transparent text-[#666663]'
            }`}
          >
            Order History ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'profile' ? 'border-[#111111] text-[#111111]' : 'border-transparent text-[#666663]'
            }`}
          >
            Saved Address &amp; Profile
          </button>
        </div>

        {tab === 'orders' ? (
          loadingOrders ? (
            <p className="text-sm text-[#666663] py-10">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="border border-[#E5E5E2] py-16 text-center space-y-4">
              <Package className="w-8 h-8 mx-auto text-[#8E8E88]" strokeWidth={1.5} />
              <p className="font-semibold text-[#111111]">No orders yet</p>
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all' })}
                className="h-10 px-6 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => (
                <article key={order.orderId} className="border border-[#E5E5E2] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E2] pb-4 text-sm">
                    <div className="space-y-0.5">
                      <p className="font-mono font-semibold text-[#111111]">{order.orderId}</p>
                      <p className="text-xs text-[#666663]">
                        {order.paymentMethod} &middot; {order.paymentStatus.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
                        {order.status}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#111111]">
                        {formatINR(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className="w-12 h-16 bg-[#F1F1EF] shrink-0 overflow-hidden">
                          <SmartImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 text-xs">
                          <p className="font-semibold text-[#111111] truncate">{item.name}</p>
                          <p className="text-[#666663]">
                            {item.colorName} &middot; {item.size} &middot; x{item.quantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {order.trackingNote && (
                    <p className="text-xs text-[#444440] bg-[#F7F7F5] px-3 py-2">
                      Update: {order.trackingNote}
                    </p>
                  )}

                  {order.status === 'Pending' && (
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => void handleCancel(order.orderId)}
                        className="text-xs text-red-700 hover:underline font-medium cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        ) : (
          <form onSubmit={handleSaveProfile} className="max-w-xl space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111111]">Full Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-11 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111111]">Mobile Number</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111111]">Delivery Address</span>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full p-3 border border-[#E5E5E2] text-sm"
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 px-3 border border-[#E5E5E2] text-sm"
              />
              <input
                type="text"
                placeholder="State"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="h-11 px-3 border border-[#E5E5E2] text-sm"
              />
              <input
                type="text"
                placeholder="PIN Code"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                className="h-11 px-3 border border-[#E5E5E2] text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-7 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Details'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
