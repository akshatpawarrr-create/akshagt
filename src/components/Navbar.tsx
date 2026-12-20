import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X, Heart, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { AppPage } from '../types/store';

export const Navbar: React.FC = () => {
  const {
    page,
    navigate,
    settings,
    cartCount,
    wishlist,
    setCartOpen,
    setSearchOpen,
    user,
    isAdmin,
  } = useStore();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: { label: string; target: AppPage }[] = [
    { label: 'Home', target: 'home' },
    { label: 'Shop', target: 'shop' },
    { label: 'Collections', target: 'collections' },
    { label: 'About', target: 'about' },
    { label: 'Contact', target: 'contact' },
  ];

  const handleNav = (target: AppPage) => {
    setMobileMenuOpen(false);
    if (target === 'shop') {
      navigate('shop', { category: 'all', collection: 'all' });
    } else {
      navigate(target);
    }
  };

  return (
    <div className="sticky top-0 z-40 w-full">
      {settings.announcementEnabled && !bannerDismissed && (
        <div className="relative bg-[#111111] text-white h-8 px-4 flex items-center justify-center text-[11px] tracking-wide">
          <p className="truncate max-w-[85vw] text-center">{settings.announcementText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-white/95 backdrop-blur-sm border-b border-[#E5E5E2] h-16">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 -ml-2 text-[#111111] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="font-display text-xl sm:text-2xl font-bold tracking-[0.06em] text-[#111111] whitespace-nowrap shrink-0 cursor-pointer"
            >
              MEN&apos;S WEAR
            </button>
          </div>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 lg:gap-8" aria-label="Primary navigation">
            {navLinks.map((item) => {
              const active = page === item.target;
              return (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => handleNav(item.target)}
                  className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#111111] font-semibold' : 'text-[#666663] hover:text-[#111111] font-medium'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#111111] transition-transform duration-200 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Search, Wishlist/Account, Cart */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="w-10 h-10 flex items-center justify-center text-[#111111] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => handleNav('wishlist')}
              aria-label="Wishlist"
              className="hidden sm:flex relative w-10 h-10 items-center justify-center text-[#111111] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.75} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[10px] font-mono tabular-nums font-semibold leading-none text-[#111111]">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('account')}
              aria-label={user ? 'My Account' : 'Sign In'}
              className="w-10 h-10 flex items-center justify-center text-[#111111] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                aria-label="Admin Dashboard"
                title="Admin Dashboard"
                className={`hidden sm:flex w-10 h-10 items-center justify-center transition-colors cursor-pointer ${
                  page === 'admin' ? 'bg-[#111111] text-white' : 'text-[#111111] hover:bg-[#F4F4F2]'
                }`}
              >
                <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative h-10 px-2.5 flex items-center gap-1.5 text-[#111111] hover:bg-[#F4F4F2] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
              <span className="text-xs font-mono tabular-nums font-semibold">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 z-50 bg-white border-t border-[#E5E5E2] overflow-y-auto animate-fade-in">
          <nav className="flex flex-col px-6 py-6 divide-y divide-[#E5E5E2]">
            {navLinks.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className="py-4 text-left font-display text-2xl font-semibold tracking-wide text-[#111111] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('wishlist')}
              className="py-4 text-left text-sm font-medium text-[#666663] cursor-pointer"
            >
              Wishlist ({wishlist.length})
            </button>
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="py-4 text-left text-sm font-medium text-[#666663] cursor-pointer"
            >
              {user ? `Account (${user.displayName || user.email})` : 'Sign In / Orders'}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className="py-4 text-left text-sm font-semibold text-[#111111] cursor-pointer"
              >
                Admin Dashboard
              </button>
            )}
          </nav>
        </div>
      )}
    </div>
  );
};
