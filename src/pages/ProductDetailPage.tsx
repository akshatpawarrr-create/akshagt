import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, RotateCcw, Truck, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from '../components/SmartImage';
import { ProductCard } from '../components/ProductCard';
import type { ProductSize } from '../types/store';

export const ProductDetailPage: React.FC = () => {
  const {
    products,
    selectedProductId,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    settings,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId],
  );

  const [colorIdx, setColorIdx] = useState(0);
  const [imageIdx, setImageIdx] = useState(0);
  const [size, setSize] = useState<ProductSize>('M');
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<'material' | 'shipping' | 'care'>('material');

  useEffect(() => {
    setColorIdx(0);
    setImageIdx(0);
    setQty(1);
    if (product) {
      const firstVariant = product.variants[0];
      const inStockSize = product.sizes.find((s) => Number(firstVariant?.stockBySize[s] ?? 0) > 0);
      setSize(inStockSize || product.sizes[0] || 'M');
    }
  }, [product?.id]);

  // Reset gallery index to 0 when color changes so main image & gallery immediately switch
  const handleSelectColor = (idx: number) => {
    setColorIdx(idx);
    setImageIdx(0);
    setQty(1);
    const nextVariant = product?.variants[idx];
    if (nextVariant && Number(nextVariant.stockBySize[size] ?? 0) <= 0) {
      const fallbackSize = product.sizes.find((s) => Number(nextVariant.stockBySize[s] ?? 0) > 0);
      if (fallbackSize) setSize(fallbackSize);
    }
  };

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 py-20 text-center space-y-4">
        <p className="font-display text-2xl font-bold">Product not found</p>
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'all' })}
          className="px-6 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const activeVariant = product.variants[colorIdx] || product.variants[0];
  const gallery = activeVariant?.images?.length ? activeVariant.images : [''];
  const currentStock = Number(activeVariant?.stockBySize[size] ?? 0);
  const isSaved = wishlist.includes(product.id);
  const related = products.filter((p) => p.active && p.id !== product.id).slice(0, 4);

  const handleBuyNow = () => {
    if (addToCart(product, activeVariant.colorName, size, qty, false)) {
      navigate('checkout');
    }
  };

  return (
    <main className="bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
        {/* Breadcrumb */}
        <button
          type="button"
          onClick={() => navigate('shop', { category: 'all' })}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#666663] hover:text-[#111111] mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Shop
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Color-specific Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[3/4] bg-[#F1F1EF] overflow-hidden">
              <SmartImage
                src={gallery[imageIdx] || gallery[0] || ''}
                alt={`${product.name} in ${activeVariant?.colorName}`}
                filterToken={activeVariant?.filterToken}
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${activeVariant.colorName}-${idx}`}
                    type="button"
                    onClick={() => setImageIdx(idx)}
                    aria-label={`View image ${idx + 1} for ${activeVariant.colorName}`}
                    className={`aspect-[3/4] bg-[#F1F1EF] overflow-hidden border transition-colors cursor-pointer ${
                      idx === imageIdx ? 'border-[#111111]' : 'border-transparent hover:border-[#B8B8B2]'
                    }`}
                  >
                    <SmartImage
                      src={imgUrl}
                      alt={`${product.name} ${activeVariant.colorName} view ${idx + 1}`}
                      filterToken={activeVariant?.filterToken}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Sticky Purchase Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-2 border-b border-[#E5E5E2] pb-5">
              <div className="flex items-center gap-2 text-xs text-[#666663] uppercase tracking-wider">
                <span>{product.collection}</span>
                <span aria-hidden="true">&middot;</span>
                <span>{product.category.replace(/-/g, ' ')}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] leading-tight">
                {product.name}
              </h1>
              <div className="flex items-baseline gap-3 pt-1 font-mono tabular-nums">
                <span className="text-2xl font-semibold text-[#111111]">
                  {formatINR(product.sellingPrice)}
                </span>
                {product.originalPrice > product.sellingPrice && (
                  <>
                    <span className="text-base text-[#8E8E88] line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                    <span className="text-xs font-semibold text-[#111111]">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#666663]">Inclusive of all taxes</p>
            </div>

            <p className="text-sm text-[#444440] leading-relaxed">{product.description}</p>

            {/* Color Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#111111]">
                  Color: <span className="font-normal normal-case tracking-normal text-[#666663]">{activeVariant?.colorName}</span>
                </span>
                <span className="text-[#666663]">{product.variants.length} colors</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {product.variants.map((v, idx) => {
                  const selected = idx === colorIdx;
                  const varTotal = Object.values(v.stockBySize).reduce((s, n) => s + (Number(n) || 0), 0);
                  return (
                    <button
                      key={v.colorName}
                      type="button"
                      onClick={() => handleSelectColor(idx)}
                      className={`inline-flex items-center gap-2 px-3 py-2 border text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#111111] bg-[#111111] text-white font-semibold'
                          : 'border-[#E5E5E2] bg-white text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/40"
                        style={{ backgroundColor: v.colorHex }}
                      />
                      <span>{v.colorName}</span>
                      {varTotal <= 0 && <span className="opacity-60">(Sold Out)</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#111111]">Select Size</span>
                <span className={currentStock > 0 ? 'text-[#111111] font-medium' : 'text-red-700 font-medium'}>
                  {currentStock <= 0
                    ? 'Out of stock in this color'
                    : currentStock <= 5
                      ? `Low stock · Only ${currentStock} left`
                      : `In stock (${currentStock} available)`}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {product.sizes.map((sz) => {
                  const szStock = Number(activeVariant?.stockBySize[sz] ?? 0);
                  const active = sz === size;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={szStock <= 0}
                      onClick={() => {
                        setSize(sz);
                        setQty(1);
                      }}
                      className={`h-12 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed disabled:line-through ${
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

            {/* Quantity & CTA Buttons */}
            <div className="space-y-3 pt-1">
              <div className="flex gap-3">
                <div className="inline-flex items-center border border-[#E5E5E2] h-12 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-full flex items-center justify-center hover:bg-[#F4F4F2] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-mono tabular-nums font-semibold">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, currentStock), q + 1))}
                    disabled={qty >= currentStock}
                    aria-label="Increase quantity"
                    className="w-10 h-full flex items-center justify-center hover:bg-[#F4F4F2] disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={currentStock <= 0}
                  onClick={() => addToCart(product, activeVariant.colorName, size, qty, true)}
                  className="flex-1 h-12 bg-[#111111] text-white text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#2A2A28] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {currentStock > 0 ? 'Add to Bag' : 'Out of Stock'}
                </button>

                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="w-12 h-12 border border-[#E5E5E2] flex items-center justify-center hover:border-[#111111] transition-colors cursor-pointer shrink-0"
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#111111]' : ''}`} />
                </button>
              </div>

              <button
                type="button"
                disabled={currentStock <= 0}
                onClick={handleBuyNow}
                className="w-full h-12 border border-[#111111] text-[#111111] text-xs font-semibold tracking-[0.14em] uppercase hover:bg-[#111111] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                Buy Now
              </button>
            </div>

            {/* Shipping Assurance */}
            <div className="grid grid-cols-2 gap-4 py-4 border-y border-[#E5E5E2] text-xs text-[#666663]">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
                <span>Free express shipping above {formatINR(settings.freeShippingThreshold)}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" />
                <span>7-day size exchange &amp; easy returns</span>
              </div>
            </div>

            {/* Accordions */}
            <div className="divide-y divide-[#E5E5E2] border-b border-[#E5E5E2]">
              {[
                {
                  key: 'material' as const,
                  title: 'Material & Fit Details',
                  content: `${product.material}. ${product.fitNotes}`,
                },
                {
                  key: 'care' as const,
                  title: 'Garment Care',
                  content: product.careInstructions,
                },
                {
                  key: 'shipping' as const,
                  title: 'Shipping & Returns',
                  content: `Orders dispatch within 24–48 business hours. Standard delivery takes 3–5 business days across India. Cash on Delivery (COD) and online payment via Razorpay are supported. Returns/exchanges accepted within 7 days of delivery in unworn condition.`,
                },
              ].map((sec) => (
                <div key={sec.key}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === sec.key ? 'material' : sec.key)}
                    className="w-full py-4 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#111111] cursor-pointer"
                  >
                    {sec.title}
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${openAccordion === sec.key ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openAccordion === sec.key && (
                    <p className="pb-4 text-sm text-[#666663] leading-relaxed">{sec.content}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#E5E5E2]">
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#111111] mb-8">
              Complete the Silhouette
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
