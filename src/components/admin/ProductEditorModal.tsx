import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  ALL_SIZES,
  type Product,
  type ProductCategorySlug,
  type ProductSize,
  type ProductVariant,
  type VariantFilterToken,
} from '../../types/store';
import {
  computeTotalStock,
  getDiscountPercent,
  IMG_HOODIE_BLACK,
  slugify,
  stockMatrix,
} from '../../lib/catalog';

interface ProductEditorModalProps {
  initial?: Product | null;
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}

const CATEGORIES: ProductCategorySlug[] = [
  't-shirts',
  'oversized-t-shirts',
  'hoodies',
  'jackets',
  'cargo-pants',
  'accessories',
];

const FILTER_TOKENS: VariantFilterToken[] = [
  'none',
  'charcoal',
  'stone',
  'olive',
  'bone',
  'sand',
  'slate',
];

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  initial,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState<ProductCategorySlug>(initial?.category || 'hoodies');
  const [collectionName, setCollectionName] = useState(initial?.collection || 'Core Uniform');
  const [description, setDescription] = useState(initial?.description || '');
  const [material, setMaterial] = useState(initial?.material || '100% Combed Organic Cotton');
  const [fitNotes, setFitNotes] = useState(initial?.fitNotes || 'Relaxed boxy fit.');
  const [careInstructions, setCareInstructions] = useState(
    initial?.careInstructions || 'Machine wash cold inside-out.',
  );
  const [originalPrice, setOriginalPrice] = useState(initial?.originalPrice ?? 3999);
  const [sellingPrice, setSellingPrice] = useState(initial?.sellingPrice ?? 2999);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [isNewArrival, setIsNewArrival] = useState(initial?.isNewArrival ?? true);
  const [isTrending, setIsTrending] = useState(initial?.isTrending ?? false);
  const [active, setActive] = useState(initial?.active ?? true);
  const [popularity, setPopularity] = useState(initial?.popularity ?? 80);
  const [sizes, setSizes] = useState<ProductSize[]>(initial?.sizes?.length ? initial.sizes : [...ALL_SIZES]);
  const [variants, setVariants] = useState<ProductVariant[]>(
    initial?.variants?.length
      ? initial.variants.map((v) => ({
          ...v,
          images: [...v.images],
          stockBySize: { ...v.stockBySize },
        }))
      : [
          {
            colorName: 'Obsidian Black',
            colorHex: '#171717',
            images: [IMG_HOODIE_BLACK],
            filterToken: 'none',
            stockBySize: stockMatrix(5, 10, 10, 8, 4),
          },
        ],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleSize = (sz: ProductSize) => {
    setSizes((prev) => {
      if (prev.includes(sz)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== sz);
      }
      return ALL_SIZES.filter((x) => prev.includes(x) || x === sz);
    });
  };

  const addVariant = () => {
    if (variants.length >= 8) return;
    setVariants((prev) => [
      ...prev,
      {
        colorName: `Colorway ${prev.length + 1}`,
        colorHex: '#7A7A76',
        images: [IMG_HOODIE_BLACK],
        filterToken: 'none',
        stockBySize: stockMatrix(0, 5, 5, 3, 0),
      },
    ]);
  };

  const removeVariant = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const updateStock = (idx: number, sz: ProductSize, val: number) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === idx
          ? {
              ...v,
              stockBySize: {
                ...v.stockBySize,
                [sz]: Math.max(0, Math.min(9999, Number.isFinite(val) ? val : 0)),
              },
            }
          : v,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (sellingPrice < 0 || originalPrice < 0) {
      setError('Prices cannot be negative.');
      return;
    }

    const cleanVariants = variants.map((v) => ({
      colorName: v.colorName.trim() || 'Default',
      colorHex: /^#[0-9a-fA-F]{3,8}$/.test(v.colorHex.trim()) ? v.colorHex.trim() : '#111111',
      images: v.images.map((u) => u.trim()).filter(Boolean).slice(0, 8),
      filterToken: v.filterToken || 'none',
      stockBySize: {
        S: Math.max(0, Number(v.stockBySize.S) || 0),
        M: Math.max(0, Number(v.stockBySize.M) || 0),
        L: Math.max(0, Number(v.stockBySize.L) || 0),
        XL: Math.max(0, Number(v.stockBySize.XL) || 0),
        XXL: Math.max(0, Number(v.stockBySize.XXL) || 0),
      },
    }));

    if (cleanVariants.some((v) => v.images.length === 0)) {
      setError('Each color variation must include at least one image URL.');
      return;
    }

    const id = initial?.id || `${slugify(name) || 'product'}-${Date.now().toString(36).slice(-4)}`;
    const product: Product = {
      id: id.replace(/[^a-zA-Z0-9_\-]/g, '-'),
      name: name.trim().slice(0, 120),
      slug: slugify(name) || id.toLowerCase(),
      category,
      collection: collectionName.trim().slice(0, 80) || 'Core Uniform',
      description: description.trim().slice(0, 2000),
      material: material.trim().slice(0, 300),
      fitNotes: fitNotes.trim().slice(0, 300),
      careInstructions: careInstructions.trim().slice(0, 300),
      originalPrice: Number(originalPrice),
      sellingPrice: Number(sellingPrice),
      discountPercent: getDiscountPercent(Number(originalPrice), Number(sellingPrice)),
      featured,
      isNewArrival,
      isTrending,
      active,
      popularity: Math.max(0, Number(popularity) || 0),
      sizes,
      variants: cleanVariants,
      totalStock: computeTotalStock(cleanVariants),
    };

    setSaving(true);
    try {
      await onSave(product);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/55" onClick={onClose} />
      <div className="relative bg-white border border-[#E5E5E2] max-w-4xl w-full max-h-[92vh] flex flex-col">
        <div className="px-6 h-14 border-b border-[#E5E5E2] flex items-center justify-between shrink-0">
          <h2 className="font-display text-xl font-bold text-[#111111]">
            {initial ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close modal" className="p-1.5 hover:bg-[#F4F4F2] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[#111111]">Product Name *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategorySlug)}
                className="w-full h-10 px-3 border border-[#E5E5E2] bg-white text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Collection</span>
              <input
                type="text"
                value={collectionName}
                onChange={(e) => setCollectionName(e.target.value)}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Original Price (INR)</span>
              <input
                type="number"
                min={0}
                required
                value={originalPrice}
                onChange={(e) => setOriginalPrice(Number(e.target.value))}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono tabular-nums"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Selling Price (INR)</span>
              <input
                type="number"
                min={0}
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono tabular-nums"
              />
            </label>

            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[#111111]">Description</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 border border-[#E5E5E2] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Material</span>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Fit Notes</span>
              <input
                type="text"
                value={fitNotes}
                onChange={(e) => setFitNotes(e.target.value)}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Care Instructions</span>
              <input
                type="text"
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#111111]">Popularity Score (Sort)</span>
              <input
                type="number"
                min={0}
                value={popularity}
                onChange={(e) => setPopularity(Number(e.target.value))}
                className="w-full h-10 px-3 border border-[#E5E5E2] text-sm font-mono tabular-nums"
              />
            </label>
          </div>

          {/* Flags & Sizes */}
          <div className="flex flex-wrap items-center gap-6 border-y border-[#E5E5E2] py-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[#111111]" />
              Active on Storefront
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#111111]" />
              Featured
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isNewArrival} onChange={(e) => setIsNewArrival(e.target.checked)} className="accent-[#111111]" />
              New Arrival
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isTrending} onChange={(e) => setIsTrending(e.target.checked)} className="accent-[#111111]" />
              Trending
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#111111]">Sizes Offered</p>
            <div className="flex gap-2">
              {ALL_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`h-9 w-12 text-xs font-semibold border cursor-pointer ${
                    sizes.includes(sz) ? 'bg-[#111111] text-white border-[#111111]' : 'border-[#E5E5E2] text-[#666663]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Color Variants Editor */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
                Color Variations &amp; Per-Size Stock ({variants.length}/8)
              </h3>
              <button
                type="button"
                onClick={addVariant}
                disabled={variants.length >= 8}
                className="h-8 px-3 border border-[#111111] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#111111] hover:text-white cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Color
              </button>
            </div>

            <div className="space-y-4">
              {variants.map((v, idx) => (
                <div key={idx} className="border border-[#E5E5E2] bg-[#F7F7F5] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3 flex-1">
                      <input
                        type="text"
                        placeholder="Color Name (e.g. Obsidian Black)"
                        value={v.colorName}
                        onChange={(e) => updateVariant(idx, { colorName: e.target.value })}
                        className="h-9 px-3 bg-white border border-[#E5E5E2] text-sm flex-1 min-w-[160px]"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={v.colorHex}
                          onChange={(e) => updateVariant(idx, { colorHex: e.target.value })}
                          className="w-9 h-9 border border-[#E5E5E2] bg-white cursor-pointer"
                        />
                        <input
                          type="text"
                          value={v.colorHex}
                          onChange={(e) => updateVariant(idx, { colorHex: e.target.value })}
                          className="w-24 h-9 px-2 bg-white border border-[#E5E5E2] text-xs font-mono"
                        />
                      </div>
                      <select
                        value={v.filterToken || 'none'}
                        onChange={(e) => updateVariant(idx, { filterToken: e.target.value as VariantFilterToken })}
                        className="h-9 px-2 bg-white border border-[#E5E5E2] text-xs"
                        title="Optional tonal tint for shared photography"
                      >
                        {FILTER_TOKENS.map((t) => (
                          <option key={t} value={t}>
                            Tone: {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(idx)}
                        className="text-red-700 hover:text-red-900 p-1.5 cursor-pointer"
                        aria-label="Remove color variant"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Images per color */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-[#666663]">
                      Image URLs for {v.colorName} (one URL per line — supports HTTPS or /src/assets/images/...)
                    </span>
                    <textarea
                      rows={2}
                      value={v.images.join('\n')}
                      onChange={(e) =>
                        updateVariant(idx, {
                          images: e.target.value.split('\n'),
                        })
                      }
                      className="w-full p-2.5 bg-white border border-[#E5E5E2] text-xs font-mono"
                    />
                  </div>

                  {/* Stock per size */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-[#666663]">Stock Count by Size</span>
                    <div className="grid grid-cols-5 gap-2">
                      {ALL_SIZES.map((sz) => (
                        <label key={sz} className="block space-y-1 text-center">
                          <span className="text-[11px] font-semibold text-[#111111]">{sz}</span>
                          <input
                            type="number"
                            min={0}
                            value={v.stockBySize[sz] ?? 0}
                            onChange={(e) => updateStock(idx, sz, Number(e.target.value))}
                            className="w-full h-9 px-2 bg-white border border-[#E5E5E2] text-xs font-mono tabular-nums text-center"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>}

          <div className="flex justify-end gap-3 border-t border-[#E5E5E2] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 border border-[#E5E5E2] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-6 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : initial ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
