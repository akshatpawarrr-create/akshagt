import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const CollectionsPage: React.FC = () => {
  const { products, navigate } = useStore();

  const grouped = useMemo(() => {
    const active = products.filter((p) => p.active);
    const map = new Map<string, typeof active>();
    active.forEach((p) => {
      const key = p.collection || 'Core Uniform';
      map.set(key, [...(map.get(key) || []), p]);
    });
    return Array.from(map.entries());
  }, [products]);

  return (
    <main className="bg-white min-h-[70vh]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-16">
        <div className="border-b border-[#E5E5E2] pb-8 space-y-2 max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#666663]">Curated Lines</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#111111]">
            Collections
          </h1>
          <p className="text-sm sm:text-base text-[#666663] leading-relaxed">
            Each MEN&apos;S WEAR release is developed as a cohesive monochrome uniform — engineered to layer effortlessly across seasons.
          </p>
        </div>

        {grouped.map(([colName, items]) => (
          <section key={colName} className="space-y-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#666663] font-mono tabular-nums">{items.length} pieces</p>
                <h2 className="font-display text-3xl font-bold text-[#111111]">{colName}</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('shop', { collection: colName, category: 'all' })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#111111] hover:underline underline-offset-4 cursor-pointer"
              >
                Shop {colName}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
              {items.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
};
