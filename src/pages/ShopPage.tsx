import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ALL_SIZES, type ProductCategorySlug, type ProductSize } from '../types/store';
import { ProductCard } from '../components/ProductCard';

type SortKey = 'newest' | 'popular' | 'price-asc' | 'price-desc';

const CATEGORY_OPTIONS: { slug: ProductCategorySlug | 'all'; label: string }[] = [
  { slug: 'all', label: 'All Pieces' },
  { slug: 't-shirts', label: 'T-Shirts' },
  { slug: 'oversized-t-shirts', label: 'Oversized T-Shirts' },
  { slug: 'hoodies', label: 'Hoodies' },
  { slug: 'jackets', label: 'Jackets' },
  { slug: 'cargo-pants', label: 'Cargo Pants' },
  { slug: 'accessories', label: 'Accessories' },
];

export const ShopPage: React.FC = () => {
  const { products, shopCategory, setShopCategory, shopCollection, setShopCollection } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState<ProductSize | 'all'>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(8);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    activeProducts.forEach((p) => {
      p.variants.forEach((v) => {
        if (!map.has(v.colorName)) map.set(v.colorName, v.colorHex);
      });
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [activeProducts]);

  const collections = useMemo(() => {
    return Array.from(new Set(activeProducts.map((p) => p.collection).filter(Boolean)));
  }, [activeProducts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeProducts.filter((p) => {
      if (shopCategory !== 'all' && p.category !== shopCategory) return false;
      if (shopCollection !== 'all' && p.collection !== shopCollection) return false;
      if (p.sellingPrice > maxPrice) return false;
      if (selectedSize !== 'all') {
        const hasSizeStock = p.variants.some((v) => Number(v.stockBySize[selectedSize] ?? 0) > 0);
        if (!hasSizeStock) return false;
      }
      if (selectedColor !== 'all') {
        const hasColor = p.variants.some((v) => v.colorName === selectedColor);
        if (!hasColor) return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.category,
          p.collection,
          p.material,
          p.description,
          ...p.variants.map((v) => v.colorName),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'popular') sorted.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.sellingPrice - b.sellingPrice);
    if (sortBy === 'price-desc') sorted.sort((a, b) => b.sellingPrice - a.sellingPrice);
    if (sortBy === 'newest') {
      sorted.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }
    return sorted;
  }, [activeProducts, maxPrice, searchQuery, selectedColor, selectedSize, shopCategory, shopCollection, sortBy]);

  const resetFilters = () => {
    setShopCategory('all');
    setShopCollection('all');
    setSearchQuery('');
    setSelectedSize('all');
    setSelectedColor('all');
    setMaxPrice(10000);
    setSortBy('newest');
    setVisibleCount(8);
  };

  const hasActiveFilters =
    shopCategory !== 'all' ||
    shopCollection !== 'all' ||
    selectedSize !== 'all' ||
    selectedColor !== 'all' ||
    maxPrice < 10000 ||
    searchQuery.trim().length > 0;

  return (
    <main className="bg-white min-h-[70vh]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E5E5E2] pb-8 mb-8">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">
              {shopCollection !== 'all' ? shopCollection : 'Complete Catalog'}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#111111]">
              {CATEGORY_OPTIONS.find((c) => c.slug === shopCategory)?.label || 'Shop All'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#8E8E88] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or colors..."
                className="w-full h-10 pl-9 pr-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort products"
              className="h-10 px-3 border border-[#E5E5E2] bg-white text-sm text-[#111111] focus:border-[#111111]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="lg:hidden h-10 px-4 border border-[#111111] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Sidebar Filters */}
          <aside className={`lg:col-span-3 space-y-8 ${filtersOpen ? 'block' : 'hidden lg:block'}`}>
            {/* Category */}
            <div className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Category</h2>
              <div className="flex flex-col gap-1.5">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.slug}
                    type="button"
                    onClick={() => setShopCategory(opt.slug)}
                    className={`text-left py-1 text-sm transition-colors cursor-pointer ${
                      shopCategory === opt.slug
                        ? 'text-[#111111] font-semibold underline underline-offset-4'
                        : 'text-[#666663] hover:text-[#111111]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Collection */}
            {collections.length > 0 && (
              <div className="space-y-3 border-t border-[#E5E5E2] pt-6">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Collection</h2>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShopCollection('all')}
                    className={`text-left py-1 text-sm cursor-pointer ${
                      shopCollection === 'all' ? 'text-[#111111] font-semibold underline underline-offset-4' : 'text-[#666663] hover:text-[#111111]'
                    }`}
                  >
                    All Collections
                  </button>
                  {collections.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setShopCollection(col)}
                      className={`text-left py-1 text-sm cursor-pointer ${
                        shopCollection === col ? 'text-[#111111] font-semibold underline underline-offset-4' : 'text-[#666663] hover:text-[#111111]'
                      }`}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size */}
            <div className="space-y-3 border-t border-[#E5E5E2] pt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Size</h2>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSize('all')}
                  className={`h-9 text-xs font-semibold border cursor-pointer ${
                    selectedSize === 'all'
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'border-[#E5E5E2] text-[#111111] hover:border-[#111111]'
                  }`}
                >
                  All
                </button>
                {ALL_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`h-9 text-xs font-semibold border cursor-pointer ${
                      selectedSize === sz
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'border-[#E5E5E2] text-[#111111] hover:border-[#111111]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Color */}
            <div className="space-y-3 border-t border-[#E5E5E2] pt-6">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Color</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedColor('all')}
                  className={`px-2.5 py-1 text-xs border cursor-pointer ${
                    selectedColor === 'all'
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#E5E5E2] text-[#666663]'
                  }`}
                >
                  All
                </button>
                {allColors.map((col) => (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => setSelectedColor(selectedColor === col.name ? 'all' : col.name)}
                    title={col.name}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs border cursor-pointer ${
                      selectedColor === col.name
                        ? 'border-[#111111] text-[#111111] font-semibold'
                        : 'border-[#E5E5E2] text-[#666663]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full border border-black/15" style={{ backgroundColor: col.hex }} />
                    {col.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price */}
            <div className="space-y-3 border-t border-[#E5E5E2] pt-6">
              <div className="flex justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#111111]">Max Price</span>
                <span className="font-mono tabular-nums text-[#111111]">₹{maxPrice.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={10000}
                step={250}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#111111]"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111] underline underline-offset-4 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear all filters
              </button>
            )}
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9 space-y-8">
            <div className="flex items-center justify-between text-xs text-[#666663]">
              <span className="font-mono tabular-nums">Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} products</span>
            </div>

            {filtered.length === 0 ? (
              <div className="border border-[#E5E5E2] py-20 px-6 text-center space-y-4">
                <p className="font-display text-2xl font-bold text-[#111111]">No matching pieces</p>
                <p className="text-sm text-[#666663]">Adjust your filters or search query to explore more garments.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-6 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 lg:gap-8">
                  {filtered.slice(0, visibleCount).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {visibleCount < filtered.length && (
                  <div className="flex justify-center pt-6">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 6)}
                      className="h-11 px-8 border border-[#111111] text-xs font-semibold tracking-wider uppercase hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                    >
                      Load More Products
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
