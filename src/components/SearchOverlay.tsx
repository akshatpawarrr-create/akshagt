import React, { useEffect, useMemo, useRef } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/catalog';
import { SmartImage } from './SmartImage';

export const SearchOverlay: React.FC = () => {
  const { searchOpen, setSearchOpen, globalSearch, setGlobalSearch, products, navigate } = useStore();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const matches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const active = products.filter((p) => p.active);
    if (!q) return active.slice(0, 6);
    return active.filter((p) => {
      const hay = [
        p.name,
        p.category,
        p.collection,
        p.description,
        p.material,
        ...p.variants.map((v) => v.colorName),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [globalSearch, products]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col" role="dialog" aria-modal="true" aria-label="Search Store">
      <div className="fixed inset-0 bg-black/50 animate-fade-in" onClick={() => setSearchOpen(false)} />

      <div className="relative bg-white border-b border-[#E5E5E2] max-h-[85vh] overflow-y-auto animate-fade-in">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-6">
          <div className="flex items-center gap-4 border-b border-[#111111] pb-3">
            <Search className="w-5 h-5 text-[#111111] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search hoodies, oversized tees, cargo pants, colors..."
              className="flex-1 text-lg bg-transparent text-[#111111] placeholder:text-[#8E8E88] focus:outline-none"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="text-xs text-[#666663] hover:text-[#111111] cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-1.5 hover:bg-[#F4F4F2] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-[#666663]">
            <span>{globalSearch.trim() ? `${matches.length} results` : 'Popular pieces'}</span>
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                navigate('shop', { category: 'all', collection: 'all' });
              }}
              className="inline-flex items-center gap-1 text-[#111111] font-medium hover:underline cursor-pointer"
            >
              View all in Shop
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {matches.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#666663]">
              No garments matched &ldquo;{globalSearch}&rdquo;. Try searching &ldquo;hoodie&rdquo;, &ldquo;cargo&rdquo;, or &ldquo;black&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {matches.slice(0, 6).map((p) => {
                const v = p.variants[0];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate('product', { productId: p.id })}
                    className="group text-left space-y-2 cursor-pointer"
                  >
                    <div className="aspect-[3/4] bg-[#F1F1EF] overflow-hidden">
                      <SmartImage
                        src={v?.images[0] || ''}
                        alt={p.name}
                        filterToken={v?.filterToken}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <p className="text-xs font-semibold text-[#111111] truncate">{p.name}</p>
                    <p className="text-xs font-mono tabular-nums text-[#666663]">{formatINR(p.sellingPrice)}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
