import React, { useEffect, useState } from 'react';
import { ArrowLeft, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/catalog';
import { SmartImage } from '../components/SmartImage';
import type { PaymentMethod } from '../types/store';

interface RazorpayConfig {
  razorpayConfigured: boolean;
  keyId: string | null;
  mode: 'test' | 'live' | 'unconfigured';
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    subtotal,
    discountAmount,
    appliedCoupon,
    shippingCharge,
    totalAmount,
    user,
    userProfile,
    loginWithEmail,
    registerCustomer,
    placeOrder,
    navigate,
    showToast,
  } = useStore();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [rpConfig, setRpConfig] = useState<RazorpayConfig | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setCustomerName((v) => v || userProfile.displayName || '');
      setMobile((v) => v || userProfile.phone || '');
      setEmail((v) => v || userProfile.email || user?.email || '');
      setAddress((v) => v || userProfile.address || '');
      setCity((v) => v || userProfile.city || '');
      setStateName((v) => v || userProfile.state || '');
      setPinCode((v) => v || userProfile.pinCode || '');
    } else if (user) {
      setCustomerName((v) => v || user.displayName || '');
      setEmail((v) => v || user.email || '');
    }
  }, [user, userProfile]);

  useEffect(() => {
    void fetch('/api/payments/config')
      .then((r) => r.json())
      .then((data: RazorpayConfig) => setRpConfig(data))
      .catch(() => setRpConfig({ razorpayConfigured: false, keyId: null, mode: 'unconfigured' }));
  }, []);

  if (cart.length === 0) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#111111]">Your shopping bag is empty</h1>
        <p className="text-sm text-[#666663]">Add pieces to your bag before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'all' })}
          className="h-11 px-8 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Browse Storefront
        </button>
      </main>
    );
  }

  const handleInlineAuth = async () => {
    setFormError(null);
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        await loginWithEmail(authEmail, authPassword);
      } else {
        await registerCustomer(authName, authEmail, authPassword);
      }
      setAuthPassword('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const validateFields = (): string | null => {
    if (customerName.trim().length < 2) return 'Please enter your full name.';
    if (!/^[0-9+\-\s]{8,16}$/.test(mobile.trim())) return 'Please enter a valid mobile number.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return 'Please enter a valid email address.';
    if (address.trim().length < 6) return 'Please enter your complete delivery address.';
    if (city.trim().length < 2) return 'Please enter your city.';
    if (stateName.trim().length < 2) return 'Please enter your state.';
    if (!/^[0-9A-Za-z\s\-]{4,10}$/.test(pinCode.trim())) return 'Please enter a valid PIN code.';
    return null;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      setFormError('Please sign in or create an account above to place and track your order securely.');
      return;
    }

    const validationError = validateFields();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === 'COD') {
        await placeOrder({
          customerName,
          mobile,
          email,
          address,
          city,
          state: stateName,
          pinCode,
          paymentMethod: 'COD',
        });
        showToast('Order placed successfully.');
        navigate('order-confirmation');
        return;
      }

      const receipt = `MW_${Date.now()}`;
      let orderPayload: {
        error?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
      };
      try {
        orderPayload = await apiRequest('/api/payments/razorpay/order', {
          method: 'POST',
          body: { amountInr: totalAmount, receipt },
        });
      } catch (err) {
        setFormError(
          err instanceof Error
            ? err.message
            : 'Online payment gateway is unavailable right now. Please select COD.',
        );
        setSubmitting(false);
        return;
      }

      if (!orderPayload.orderId || !orderPayload.keyId) {
        setFormError(orderPayload.error || 'Online payment gateway is unavailable right now. Please select COD.');
        setSubmitting(false);
        return;
      }

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk || !window.Razorpay) {
        setFormError('Could not load Razorpay Checkout SDK. Check your connection or use Cash on Delivery.');
        setSubmitting(false);
        return;
      }

      const razorpay = new window.Razorpay({
        key: orderPayload.keyId,
        amount: orderPayload.amount,
        currency: orderPayload.currency || 'INR',
        name: "MEN'S WEAR",
        description: 'Premium Streetwear Order',
        order_id: orderPayload.orderId,
        prefill: {
          name: customerName.trim(),
          email: email.trim(),
          contact: mobile.trim(),
        },
        theme: { color: '#111111' },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setFormError('Payment popup closed before completion. Your order was not placed.');
          },
        },
        handler: async (response: RazorpayResponse) => {
          try {
            const verifyResp = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...response,
                app_order_id: receipt,
              }),
            });
            const verifyData = (await verifyResp.json()) as {
              verified?: boolean;
              verificationProof?: string;
              razorpayOrderId?: string;
              razorpayPaymentId?: string;
              error?: string;
            };

            if (!verifyResp.ok || !verifyData.verified || !verifyData.verificationProof) {
              setFormError(verifyData.error || 'Payment verification failed. Order was not marked as paid.');
              setSubmitting(false);
              return;
            }

            await placeOrder({
              customerName,
              mobile,
              email,
              address,
              city,
              state: stateName,
              pinCode,
              paymentMethod: 'RAZORPAY',
              appOrderReceipt: receipt,
              razorpayOrderId: verifyData.razorpayOrderId,
              razorpayPaymentId: verifyData.razorpayPaymentId,
              verificationProof: verifyData.verificationProof,
            });
            showToast('Payment verified and order placed.');
            navigate('order-confirmation');
          } catch (err) {
            setFormError(err instanceof Error ? err.message : 'Unable to save verified order.');
          } finally {
            setSubmitting(false);
          }
        },
      });
      razorpay.open();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place your order. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-[#F7F7F5] min-h-[75vh] py-10 lg:py-14">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'all' })}
          className="inline-flex items-center gap-2 text-xs text-[#666663] hover:text-[#111111] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Continue Shopping
        </button>

        <h1 className="font-display text-4xl font-bold tracking-tight text-[#111111] mb-8">
          Checkout
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Form */}
          <form onSubmit={handlePlaceOrder} className="lg:col-span-7 bg-white border border-[#E5E5E2] p-6 sm:p-8 space-y-8">
            {/* Inline Email/Password Auth gate */}
            {!user && (
              <div className="p-5 bg-[#F7F7F5] border border-[#E5E5E2] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#111111]">
                      {authMode === 'register' ? 'Create an account to checkout' : 'Sign in to checkout'}
                    </p>
                    <p className="text-xs text-[#666663]">Links your order securely for live status tracking.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                    className="text-xs font-semibold underline text-[#111111] cursor-pointer"
                  >
                    {authMode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {authMode === 'register' && (
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm sm:col-span-2"
                    />
                  )}
                  <input
                    type="email"
                    placeholder="Email address"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm"
                  />
                  <input
                    type="password"
                    placeholder="Password (min 6 chars)"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleInlineAuth()}
                  className="h-10 px-6 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase cursor-pointer disabled:opacity-50"
                >
                  {authBusy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account & Continue'}
                </button>
              </div>
            )}

            {/* Shipping Details */}
            <div className="space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111] border-b border-[#E5E5E2] pb-2">
                1. Delivery Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-[#111111]">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#111111]">Mobile Number *</span>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98200 12345"
                    className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#111111]">Email Address *</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-medium text-[#111111]">Complete Delivery Address *</span>
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Flat no., Building, Street, Landmark"
                    className="w-full p-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#111111]">City *</span>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Mumbai"
                    className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#111111]">State *</span>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Maharashtra"
                      className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#111111]">PIN Code *</span>
                    <input
                      type="text"
                      required
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="400001"
                      className="w-full h-11 px-3 border border-[#E5E5E2] text-sm font-mono tabular-nums focus:border-[#111111] focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Payment Options */}
            <div className="space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111] border-b border-[#E5E5E2] pb-2">
                2. Payment Method
              </h2>

              <div className="space-y-3">
                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'COD' ? 'border-[#111111] bg-[#F7F7F5]' : 'border-[#E5E5E2]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-[#111111]"
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                      <Truck className="w-4 h-4" />
                      Cash on Delivery (COD)
                    </div>
                    <p className="text-xs text-[#666663]">Pay directly in cash or UPI upon delivery at your doorstep.</p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'RAZORPAY' ? 'border-[#111111] bg-[#F7F7F5]' : 'border-[#E5E5E2]'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="RAZORPAY"
                    checked={paymentMethod === 'RAZORPAY'}
                    onChange={() => setPaymentMethod('RAZORPAY')}
                    className="mt-1 accent-[#111111]"
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
                      <CreditCard className="w-4 h-4" />
                      Online Payment via Razorpay
                      {rpConfig?.mode === 'test' && (
                        <span className="text-[10px] font-mono text-[#666663] uppercase">(Test Mode)</span>
                      )}
                    </div>
                    <p className="text-xs text-[#666663]">
                      UPI, Credit/Debit Card, NetBanking. Verified securely on the server before confirmation.
                    </p>
                    {rpConfig && !rpConfig.razorpayConfigured && (
                      <p className="text-xs text-[#8A5A00] pt-1">
                        Razorpay keys are not yet configured in environment secrets (<code className="font-mono">RAZORPAY_KEY_ID</code> &amp; <code className="font-mono">RAZORPAY_KEY_SECRET</code>). Use COD to place orders immediately.
                      </p>
                    )}
                  </div>
                </label>
              </div>
            </div>

            {formError && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-900">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !user}
              className="w-full h-12 bg-[#111111] text-white text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 hover:bg-[#2A2A28] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              {submitting
                ? 'Processing...'
                : paymentMethod === 'COD'
                  ? `Place COD Order · ${formatINR(totalAmount)}`
                  : `Pay with Razorpay · ${formatINR(totalAmount)}`}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#666663]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#111111]" />
              Authoritative server-side stock, pricing &amp; payment checks
            </div>
          </form>

          {/* Right: Summary */}
          <aside className="lg:col-span-5 bg-white border border-[#E5E5E2] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <h2 className="font-display text-xl font-bold tracking-wide text-[#111111]">
              Order Summary
            </h2>

            <div className="divide-y divide-[#E5E5E2] max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.key} className="py-3.5 flex gap-3.5 items-center">
                  <div className="w-16 h-20 bg-[#F1F1EF] shrink-0 overflow-hidden">
                    <SmartImage src={item.image} alt={item.name} filterToken={item.filterToken} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#111111] truncate">{item.name}</p>
                    <p className="text-xs text-[#666663]">
                      {item.colorName} &middot; Size {item.size} &middot; Qty {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-semibold text-[#111111] shrink-0">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E5E5E2] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#666663]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#111111]">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#111111]">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#666663]">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-[#111111]">
                  {shippingCharge === 0 ? 'Free' : formatINR(shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111111] pt-3 border-t border-[#E5E5E2]">
                <span>Payable Total</span>
                <span className="font-mono tabular-nums">{formatINR(totalAmount)}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
