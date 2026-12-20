import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from './SmartImage';
import type { ProductSize } from '../types/store';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart, navigate } = useStore();
  const [colorIdx, setColorIdx] = useState(0);
  const [size, setSize] = useState<ProductSize>('M');

  useEffect(() => {
    setColorIdx(0);
    if (quickViewProduct) {
      const firstVariant = quickViewProduct.variants[0];
      const availableSize = quickViewProduct.sizes.find(
        (s) => Number(firstVariant?.stockBySize[s] ?? 0) > 0,
      );
      setSize(availableSize || quickViewProduct.sizes[0] || 'M');
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const variant = quickViewProduct.variants[colorIdx] || quickViewProduct.variants[0];
  const stockForSelection = Number(variant?.stockBySize[size] ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${quickViewProduct.name}`}
    >
      <div
        className="fixed inset-0 bg-black/55 animate-fade-in"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="relative bg-white max-w-3xl w-full grid grid-cols-1 md:grid-cols-2 border border-[#E5E5E2] overflow-hidden max-h-[90vh] overflow-y-auto animate-fade-in">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 bg-white/90 hover:bg-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[3/4] md:aspect-auto bg-[#F1F1EF]">
          <SmartImage
            src={variant?.images?.[0] || ''}
            alt={`${quickViewProduct.name} in ${variant?.colorName}`}
            filterToken={variant?.filterToken}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-[#666663]">
                {quickViewProduct.collection} &middot; {quickViewProduct.category.replace(/-/g, ' ')}
              </p>
              <h2 className="font-display text-2xl font-bold tracking-wide text-[#111111]">
                {quickViewProduct.name}
              </h2>
            </div>

            <div className="flex items-baseline gap-2.5 font-mono tabular-nums">
              <span className="text-xl font-semibold text-[#111111]">
                {formatINR(quickViewProduct.sellingPrice)}
              </span>
              {quickViewProduct.originalPrice > quickViewProduct.sellingPrice && (
                <>
                  <span className="text-sm text-[#8E8E88] line-through">
                    {formatINR(quickViewProduct.originalPrice)}
                  </span>
                  <span className="text-xs font-medium text-[#111111]">
                    {quickViewProduct.discountPercent}% OFF
                  </span>
                </>
              )}
            </div>

            <p className="text-sm text-[#666663] leading-relaxed line-clamp-3">
              {quickViewProduct.description}
            </p>

            {/* Color selector */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#111111]">
                Color: <span className="text-[#666663]">{variant?.colorName}</span>
              </p>
              <div className="flex items-center gap-2.5">
                {quickViewProduct.variants.map((v, idx) => (
                  <button
                    key={v.colorName}
                    type="button"
                    onClick={() => setColorIdx(idx)}
                    aria-label={v.colorName}
                    className={`w-7 h-7 rounded-full p-0.5 border transition-colors cursor-pointer ${
                      idx === colorIdx ? 'border-[#111111]' : 'border-[#D4D4CE]'
                    }`}
                  >
                    <span
                      className="block w-full h-full rounded-full"
                      style={{ backgroundColor: v.colorHex }}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Size selector */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[#111111]">Size</span>
                <span className="text-[#666663]">
                  {stockForSelection > 0 ? `${stockForSelection} in stock` : 'Out of stock'}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {quickViewProduct.sizes.map((sz) => {
                  const qty = Number(variant?.stockBySize[sz] ?? 0);
                  const active = sz === size;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={qty <= 0}
                      onClick={() => setSize(sz)}
                      className={`h-10 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-[#E5E5E2] hover:border-[#111111]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={stockForSelection <= 0}
              onClick={() => {
                if (addToCart(quickViewProduct, variant.colorName, size, 1, true)) {
                  setQuickViewProduct(null);
                }
              }}
              className="w-full h-11 bg-[#111111] text-white text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#2A2A28] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {stockForSelection > 0 ? 'Add to Bag' : 'Out of Stock'}
            </button>
            <button
              type="button"
              onClick={() => navigate('product', { productId: quickViewProduct.id })}
              className="w-full py-2 text-xs font-semibold text-[#111111] inline-flex items-center justify-center gap-1.5 hover:underline cursor-pointer"
            >
              View Full Product Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
