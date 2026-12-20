import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Copy, Check, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  IMG_BOMBER_BLACK,
  IMG_CARGO_SLATE,
  IMG_HERO,
  IMG_HOODIE_BLACK,
  IMG_HOODIE_STONE,
  IMG_TEE_CHARCOAL,
} from '../lib/catalog';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';

export const HomePage: React.FC = () => {
  const { products, categories, settings, reviews, navigate, showToast, user, submitReview } = useStore();
  const [copiedCode, setCopiedCode] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revProduct, setRevProduct] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const trending = useMemo(
    () => activeProducts.filter((p) => p.isTrending).slice(0, 4),
    [activeProducts],
  );
  const newArrivals = useMemo(
    () => activeProducts.filter((p) => p.isNewArrival).slice(0, 4),
    [activeProducts],
  );

  const featuredCollections = useMemo(
    () => [
      {
        name: 'Core Uniform',
        subtitle: '500gsm fleece & mineral-washed jersey built for daily rotation.',
        image: IMG_HOODIE_BLACK,
        count: activeProducts.filter((p) => p.collection === 'Core Uniform').length,
      },
      {
        name: 'Archive Drop 04',
        subtitle: 'Technical nylon-cotton cargos and cropped brushed twill outerwear.',
        image: IMG_CARGO_SLATE,
        count: activeProducts.filter((p) => p.collection === 'Archive Drop 04').length,
      },
      {
        name: 'Noir Studio',
        subtitle: 'Monochrome layering shells and relaxed studio silhouettes.',
        image: IMG_BOMBER_BLACK,
        count: activeProducts.filter((p) => p.collection === 'Noir Studio').length,
      },
    ],
    [activeProducts],
  );

  const galleryItems = [
    { src: IMG_HERO, alt: "MEN'S WEAR campaign editorial" },
    { src: IMG_HOODIE_BLACK, alt: 'Monolith Obsidian Hoodie' },
    { src: IMG_TEE_CHARCOAL, alt: 'Concrete Charcoal Oversized Tee' },
    { src: IMG_HOODIE_STONE, alt: 'Stone Ash Heavyweight Hoodie' },
    { src: IMG_CARGO_SLATE, alt: 'Architectural Graphite Cargo' },
    { src: IMG_BOMBER_BLACK, alt: 'Apex Matte Twill Bomber' },
  ];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(settings.promoCode || 'DROP20');
      setCopiedCode(true);
      showToast(`Copied coupon code ${settings.promoCode || 'DROP20'}.`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast(`Use code ${settings.promoCode || 'DROP20'} at checkout.`, 'info');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevBusy(true);
    const res = await submitReview({
      authorName: revName || user?.displayName || 'Customer',
      city: revCity || 'India',
      rating: revRating,
      productName: revProduct || 'MEN\'S WEAR Essential',
      comment: revComment,
    });
    setRevBusy(false);
    showToast(res.message, res.ok ? 'success' : 'error');
    if (res.ok) {
      setShowReviewForm(false);
      setRevComment('');
      setRevProduct('');
    }
  };

  return (
    <main className="bg-white">
      {/* 1. Cinematic Hero Banner */}
      <section className="relative w-full h-[78vh] min-h-[540px] max-h-[820px] bg-[#141414] overflow-hidden">
        <SmartImage
          src={settings.heroImageUrl || IMG_HERO}
          alt="MEN'S WEAR Premium Streetwear Campaign"
          loading="eager"
          className="w-full h-full object-cover object-[70%_25%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/48 to-black/10"
        />

        <div className="absolute inset-0 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col justify-center">
          <div className="max-w-xl space-y-6">
            <p className="text-xs font-medium tracking-[0.22em] uppercase text-white/80">
              Season 04 &middot; New Release
            </p>
            <h1 className="font-display text-[clamp(3rem,6.4vw,5.25rem)] font-bold leading-[0.94] tracking-tight text-white [text-wrap:balance]">
              {settings.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-white/85 max-w-md leading-relaxed">
              {settings.heroSubheading}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('shop', { category: 'all', collection: 'all' })}
                className="h-12 px-8 bg-white text-[#111111] text-xs font-semibold tracking-[0.14em] uppercase inline-flex items-center gap-2.5 hover:bg-[#E5E5E2] transition-colors cursor-pointer"
              >
                Shop Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('collections')}
                className="h-12 px-7 border border-white/60 text-white text-xs font-semibold tracking-[0.14em] uppercase hover:bg-white hover:text-[#111111] transition-colors cursor-pointer"
              >
                Explore Collections
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Categories</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all', collection: 'all' })}
            className="text-xs font-semibold tracking-wider uppercase text-[#111111] inline-flex items-center gap-1 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View All
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categories.filter((c) => c.active).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate('shop', { category: cat.slug, collection: 'all' })}
              className="group text-left space-y-3 cursor-pointer"
            >
              <div className="aspect-[3/4] bg-[#F1F1EF] overflow-hidden">
                <SmartImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#111111] truncate">{cat.name}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8E88] group-hover:text-[#111111] shrink-0 transition-colors" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Trending Products */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-16 lg:pb-24">
        <div className="flex items-end justify-between gap-4 border-t border-[#E5E5E2] pt-16 mb-10">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Most Wanted</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              Trending Now
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all', collection: 'all' })}
            className="text-xs font-semibold tracking-wider uppercase text-[#111111] inline-flex items-center gap-1 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Shop All
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {trending.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. Editorial Promotional Banner */}
      <section className="bg-[#111111] text-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6A29A]">Limited Studio Release</p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.02] [text-wrap:balance]">
              {settings.promoHeadline}
            </h2>
            <p className="text-sm sm:text-base text-[#C8C8C2] max-w-xl leading-relaxed">
              {settings.promoSubheading}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('shop', { collection: 'Archive Drop 04', category: 'all' })}
                className="h-11 px-7 bg-white text-[#111111] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#E5E5E2] transition-colors cursor-pointer"
              >
                Shop the Drop
              </button>
              {settings.promoCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="h-11 px-5 border border-[#444440] text-white text-xs font-mono tracking-wider uppercase inline-flex items-center gap-2 hover:border-white transition-colors cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {settings.promoCode}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="aspect-[3/4] bg-[#1F1F1E] overflow-hidden">
              <SmartImage src={IMG_HOODIE_STONE} alt="Stone Ash Heavy Hoodie" className="w-full h-full object-cover" />
            </div>
            <div className="aspect-[3/4] bg-[#1F1F1E] overflow-hidden translate-y-4">
              <SmartImage src={IMG_CARGO_SLATE} alt="Architectural Cargo Pants" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* 5. New Arrivals */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Freshly Cut</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              New Arrivals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop', { category: 'all', collection: 'all' })}
            className="text-xs font-semibold tracking-wider uppercase text-[#111111] inline-flex items-center gap-1 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse All
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 6. Featured Collections */}
      <section className="bg-[#F7F7F5] border-y border-[#E5E5E2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div className="space-y-1.5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Editorial Lines</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
                Featured Collections
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('collections')}
              className="text-xs font-semibold tracking-wider uppercase text-[#111111] inline-flex items-center gap-1 hover:underline underline-offset-4 cursor-pointer"
            >
              All Collections
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {featuredCollections.map((col) => (
              <button
                key={col.name}
                type="button"
                onClick={() => navigate('shop', { collection: col.name, category: 'all' })}
                className="group text-left bg-white border border-[#E5E5E2] overflow-hidden flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] bg-[#F1F1EF] overflow-hidden w-full">
                  <SmartImage
                    src={col.image}
                    alt={col.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 space-y-2 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs text-[#666663]">
                    <span>{col.count} pieces</span>
                    <ArrowUpRight className="w-4 h-4 text-[#111111]" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#111111]">{col.name}</h3>
                  <p className="text-sm text-[#666663] leading-relaxed">{col.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Customer Reviews */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Community Feedback</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111111]">
              Worn &amp; Reviewed
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowReviewForm((v) => !v)}
            className="text-xs font-semibold tracking-wider uppercase text-[#111111] border border-[#111111] px-4 py-2 hover:bg-[#111111] hover:text-white transition-colors cursor-pointer self-start sm:self-auto"
          >
            {showReviewForm ? 'Close Form' : 'Write a Review'}
          </button>
        </div>

        {showReviewForm && (
          <form
            onSubmit={handleSubmitReview}
            className="mb-10 p-6 border border-[#E5E5E2] bg-[#F7F7F5] grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {!user && (
              <p className="md:col-span-2 text-xs text-[#666663]">
                Sign in from your Account page to publish a verified customer review.
              </p>
            )}
            <input
              type="text"
              required
              placeholder="Your name"
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm"
            />
            <input
              type="text"
              placeholder="City"
              value={revCity}
              onChange={(e) => setRevCity(e.target.value)}
              className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm"
            />
            <input
              type="text"
              placeholder="Product purchased"
              value={revProduct}
              onChange={(e) => setRevProduct(e.target.value)}
              className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm"
            />
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="h-10 px-3 bg-white border border-[#E5E5E2] text-sm"
            >
              <option value={5}>5 — Exceptional</option>
              <option value={4}>4 — Very Good</option>
              <option value={3}>3 — Good</option>
              <option value={2}>2 — Fair</option>
              <option value={1}>1 — Poor</option>
            </select>
            <textarea
              required
              minLength={8}
              placeholder="Share your thoughts on fabric weight, drape, and sizing..."
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              className="md:col-span-2 p-3 bg-white border border-[#E5E5E2] text-sm h-24"
            />
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={revBusy || !user}
                className="h-10 px-6 bg-[#111111] text-white text-xs font-semibold tracking-wider uppercase disabled:opacity-40 cursor-pointer"
              >
                {revBusy ? 'Submitting...' : 'Post Review'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {reviews.slice(0, 3).map((rev) => (
            <article key={rev.id} className="border-t border-[#111111] pt-6 space-y-4 flex flex-col">
              <div className="flex items-center gap-0.5 text-[#111111]" aria-label={`${rev.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-[#111111]' : 'text-[#D4D4CE]'}`}
                  />
                ))}
              </div>
              <p className="text-sm text-[#111111] leading-relaxed flex-1">&ldquo;{rev.comment}&rdquo;</p>
              <div className="text-xs text-[#666663] flex items-center gap-2 pt-2">
                <span className="font-semibold text-[#111111]">{rev.authorName}</span>
                {rev.city && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span>{rev.city}</span>
                  </>
                )}
                {rev.productName && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span className="truncate">{rev.productName}</span>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 8. Instagram-style Brand Gallery */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-20">
        <div className="flex items-end justify-between gap-4 border-t border-[#E5E5E2] pt-16 mb-8">
          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">Lookbook Feed</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
              {settings.instagramHandle}
            </h2>
          </div>
          <a
            href={`https://instagram.com/${settings.instagramHandle.replace('@', '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold tracking-wider uppercase text-[#111111] inline-flex items-center gap-1 hover:underline underline-offset-4"
          >
            Follow Studio
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {galleryItems.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => navigate('shop', { category: 'all', collection: 'all' })}
              className="group aspect-square bg-[#F1F1EF] overflow-hidden cursor-pointer"
            >
              <SmartImage
                src={item.src}
                alt={item.alt}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      </section>
    </main>
  );
};
