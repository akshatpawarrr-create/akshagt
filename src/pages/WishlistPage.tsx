import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { products, wishlist, navigate } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <main className="bg-white min-h-[70vh] py-12 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="border-b border-[#E5E5E2] pb-6 space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-[#666663]">Saved Pieces</p>
          <h1 className="font-display text-4xl font-bold text-[#111111]">
            Wishlist <span className="font-mono text-2xl text-[#666663] tabular-nums">({savedProducts.length})</span>
          </h1>
        </div>

        {savedProducts.length === 0 ? (
          <div className="border border-[#E5E5E2] py-20 text-center space-y-4">
            <Heart className="w-9 h-9 mx-auto text-[#B8B8B2]" strokeWidth={1.25} />
            <p className="font-semibold text-[#111111]">Your wishlist is currently empty</p>
            <p className="text-sm text-[#666663]">Tap the heart icon on any garment to save it for later.</p>
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className="h-11 px-7 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Shop Collection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
