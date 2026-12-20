import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from './SmartImage';
import type { ProductSize } from '../types/store';

export const CartDrawer: React.FC = () => {
  const {
    cartOpen,
    setCartOpen,
    cart,
    products,
    settings,
    subtotal,
    appliedCoupon,
    discountAmount,
    shippingCharge,
    totalAmount,
    updateCartQty,
    updateCartVariant,
    removeFromCart,
    applyCouponCode,
    removeCoupon,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [applying, setApplying] = useState(false);

  if (!cartOpen) return null;

  const freeShipRemaining = Math.max(0, settings.freeShippingThreshold - Math.max(0, subtotal - discountAmount));
  const freeShipPct = Math.min(
    100,
    settings.freeShippingThreshold > 0
      ? Math.round((Math.max(0, subtotal - discountAmount) / settings.freeShippingThreshold) * 100)
      : 100,
  );

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponMsg(null);
    const res = await applyCouponCode(couponInput);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
    setApplying(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-black/45 animate-fade-in"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-[#E5E5E2] animate-drawer-in">
        <div className="flex items-center justify-between px-6 h-16 border-b border-[#E5E5E2] shrink-0">
          <h2 className="font-display text-xl font-semibold tracking-wide">
            SHOPPING BAG <span className="font-mono text-sm text-[#666663] tabular-nums">({cart.reduce((s, i) => s + i.quantity, 0)})</span>
          </h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="w-9 h-9 flex items-center justify-center hover:bg-[#F4F4F2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F7F7F5] border-b border-[#E5E5E2] shrink-0">
            <p className="text-xs text-[#111111]">
              {freeShipRemaining > 0
                ? `Add ${formatINR(freeShipRemaining)} more for complimentary express shipping.`
                : 'Your order qualifies for complimentary express shipping.'}
            </p>
            <div className="w-full h-1 bg-[#E5E5E2] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#111111] transition-all duration-300"
                style={{ width: `${freeShipPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Line items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#E5E5E2]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#B8B8B2]" strokeWidth={1.25} />
              <div className="space-y-1">
                <p className="font-semibold text-[#111111]">Your bag is empty</p>
                <p className="text-sm text-[#666663]">Explore our latest heavyweight drops and essentials.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('shop', { category: 'all', collection: 'all' });
                }}
                className="px-6 py-2.5 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase hover:bg-[#2A2A28] transition-colors cursor-pointer"
              >
                Shop Collection
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const prod = products.find((p) => p.id === item.productId);
              const activeVariant = prod?.variants.find((v) => v.colorName === item.colorName);
              const availableSizes: ProductSize[] = prod?.sizes || ['S', 'M', 'L', 'XL', 'XXL'];
              return (
                <div key={item.key} className="py-5 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('product', { productId: item.productId });
                    }}
                    className="w-20 h-26 bg-[#F1F1EF] shrink-0 overflow-hidden cursor-pointer"
                  >
                    <SmartImage
                      src={item.image}
                      alt={item.name}
                      filterToken={item.filterToken}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCartOpen(false);
                          navigate('product', { productId: item.productId });
                        }}
                        className="text-left text-sm font-semibold text-[#111111] leading-snug hover:underline truncate cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#8E8E88] hover:text-[#111111] p-0.5 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Inline Color & Size selectors */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {prod && prod.variants.length > 1 ? (
                        <select
                          value={item.colorName}
                          onChange={(e) => updateCartVariant(item.key, e.target.value, item.size)}
                          aria-label={`Change color for ${item.name}`}
                          className="h-7 px-1.5 border border-[#E5E5E2] bg-white text-[#111111] text-[11px] focus:border-[#111111]"
                        >
                          {prod.variants.map((v) => (
                            <option key={v.colorName} value={v.colorName}>
                              {v.colorName}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[#666663]">{item.colorName}</span>
                      )}

                      <select
                        value={item.size}
                        onChange={(e) =>
                          updateCartVariant(item.key, item.colorName, e.target.value as ProductSize)
                        }
                        aria-label={`Change size for ${item.name}`}
                        className="h-7 px-1.5 border border-[#E5E5E2] bg-white text-[#111111] text-[11px] focus:border-[#111111]"
                      >
                        {availableSizes.map((sz) => {
                          const qty = Number(activeVariant?.stockBySize[sz] ?? item.maxStock);
                          return (
                            <option key={sz} value={sz} disabled={qty <= 0}>
                              Size {sz}{qty <= 0 ? ' (Out)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center border border-[#E5E5E2]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F4F4F2] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-mono tabular-nums font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F4F4F2] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right font-mono tabular-nums text-sm font-semibold text-[#111111]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary & Checkout */}
        {cart.length > 0 && (
          <div className="border-t border-[#E5E5E2] px-6 py-5 space-y-4 bg-white shrink-0">
            <form onSubmit={handleApplyCoupon} className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#8E8E88] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code (e.g. WELCOME10)"
                    className="w-full h-9 pl-9 pr-3 border border-[#E5E5E2] text-xs uppercase tracking-wider focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={applying}
                  className="h-9 px-4 border border-[#111111] text-xs font-semibold tracking-wider uppercase hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {applying ? '...' : 'Apply'}
                </button>
              </div>
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#111111]">
                  <span>Applied: <strong className="font-mono">{appliedCoupon.code}</strong></span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="underline text-[#666663] hover:text-[#111111] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
              {couponMsg && (
                <p className={`text-xs ${couponMsg.ok ? 'text-[#111111]' : 'text-red-700'}`}>
                  {couponMsg.text}
                </p>
              )}
            </form>

            <div className="space-y-1.5 text-sm border-t border-[#E5E5E2] pt-3">
              <div className="flex justify-between text-[#666663]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#111111]">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#111111]">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#666663]">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-[#111111]">
                  {shippingCharge === 0 ? 'Free' : formatINR(shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#E5E5E2]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatINR(totalAmount)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('checkout');
              }}
              className="w-full h-12 bg-[#111111] text-white text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#2A2A28] transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
