import React, { useState } from 'react';
import { Eye, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from './SmartImage';
import type { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, wishlist, toggleWishlist, setQuickViewProduct } = useStore();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);

  const variant = product.variants[selectedVariantIdx] || product.variants[0];
  const isSaved = wishlist.includes(product.id);
  const variantStock = variant
    ? Object.values(variant.stockBySize).reduce((sum, n) => sum + (Number(n) || 0), 0)
    : 0;

  const statusLabel =
    product.totalStock <= 0
      ? 'Sold Out'
      : product.isNewArrival
        ? 'New Arrival'
        : variantStock <= 8
          ? 'Limited Stock'
          : '';

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] bg-[#F1F1EF] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="w-full h-full block cursor-pointer"
          aria-label={`View ${product.name}`}
        >
          <SmartImage
            src={variant?.images?.[0] || ''}
            alt={`${product.name} in ${variant?.colorName || 'default'}`}
            filterToken={variant?.filterToken}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>

        {/* Subtle single quiet text label (zero pill boxes) */}
        {statusLabel && (
          <span className="absolute top-3 left-3 text-[11px] font-medium tracking-wider uppercase text-[#111111] bg-white/90 px-2 py-0.5 pointer-events-none">
            {statusLabel}
          </span>
        )}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleWishlist(product.id);
          }}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 bg-white/90 hover:bg-white flex items-center justify-center text-[#111111] transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#111111]' : ''}`} strokeWidth={1.75} />
        </button>

        {/* Hover Quick View bar */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setQuickViewProduct(product);
          }}
          className="absolute inset-x-0 bottom-0 h-10 bg-[#111111]/92 text-white text-xs font-medium tracking-wider uppercase flex items-center justify-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 focus:translate-y-0 transition-all duration-200 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          Quick View
        </button>
      </div>

      <div className="pt-3.5 flex flex-col gap-1.5 flex-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#666663] uppercase tracking-wider">
          <span className="truncate">{product.category.replace(/-/g, ' ')}</span>
          {product.discountPercent > 0 && (
            <span className="font-mono tabular-nums text-[#111111] shrink-0">-{product.discountPercent}%</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('product', { productId: product.id })}
          className="text-left text-[15px] font-semibold text-[#111111] hover:underline underline-offset-4 leading-snug cursor-pointer line-clamp-1"
        >
          {product.name}
        </button>

        <div className="flex items-center gap-2 text-sm tabular-nums font-mono">
          <span className="font-semibold text-[#111111]">{formatINR(product.sellingPrice)}</span>
          {product.originalPrice > product.sellingPrice && (
            <span className="text-[#8E8E88] line-through text-xs">{formatINR(product.originalPrice)}</span>
          )}
        </div>

        {/* Interactive color variation swatches */}
        <div className="flex items-center justify-between gap-2 pt-1.5 mt-auto">
          <div className="flex items-center gap-2" role="group" aria-label={`Colors for ${product.name}`}>
            {product.variants.map((v, idx) => (
              <button
                key={v.colorName}
                type="button"
                onClick={() => setSelectedVariantIdx(idx)}
                aria-label={`Select color ${v.colorName}`}
                title={v.colorName}
                className={`w-4 h-4 rounded-full p-[2px] border transition-colors cursor-pointer ${
                  idx === selectedVariantIdx ? 'border-[#111111]' : 'border-[#D4D4CE] hover:border-[#666663]'
                }`}
              >
                <span
                  className="block w-full h-full rounded-full"
                  style={{ backgroundColor: v.colorHex }}
                />
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#666663] truncate">
            {variantStock > 0 ? variant?.colorName : 'Out of stock'}
          </span>
        </div>
      </div>
    </article>
  );
};
