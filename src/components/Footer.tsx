import React, { useState } from 'react';
import { ArrowRight, Instagram, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { navigate, settings, subscribeNewsletter, isAdmin } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    const res = await subscribeNewsletter(email);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setEmail('');
    setSubmitting(false);
  };

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    "Hello MEN'S WEAR, I have a question regarding an order or sizing.",
  )}`;

  return (
    <footer className="bg-[#111111] text-white border-t border-[#262624]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Brand & Newsletter */}
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-3xl font-bold tracking-[0.06em]">MEN&apos;S WEAR</h2>
            <p className="text-sm text-[#B8B8B2] max-w-sm leading-relaxed">
              Architectural silhouettes and heavyweight fabrics cut for everyday identity. Subscribe for private early access to seasonal studio drops.
            </p>
            <form onSubmit={handleSubscribe} className="flex max-w-md pt-1">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="flex-1 h-11 px-4 bg-[#1B1B19] border border-[#333330] text-sm text-white placeholder:text-[#8E8E88] focus:border-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-11 px-5 bg-white text-[#111111] text-xs font-semibold tracking-wider uppercase flex items-center gap-2 hover:bg-[#E5E5E2] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                {submitting ? 'Saving' : 'Join'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
            {feedback && (
              <p className={`text-xs ${feedback.ok ? 'text-[#D8D8D2]' : 'text-[#FCA5A5]'}`}>
                {feedback.text}
              </p>
            )}
          </div>

          {/* Shop */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#8E8E88]">Shop</h3>
            <ul className="space-y-2.5 text-sm text-[#D8D8D2]">
              <li>
                <button type="button" onClick={() => navigate('shop', { category: 'all', collection: 'all' })} className="hover:text-white transition-colors cursor-pointer">
                  All Products
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('shop', { category: 'oversized-t-shirts' })} className="hover:text-white transition-colors cursor-pointer">
                  Oversized Tees
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('shop', { category: 'hoodies' })} className="hover:text-white transition-colors cursor-pointer">
                  Heavy Hoodies
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('shop', { category: 'cargo-pants' })} className="hover:text-white transition-colors cursor-pointer">
                  Cargo Pants
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('shop', { category: 'jackets' })} className="hover:text-white transition-colors cursor-pointer">
                  Outerwear
                </button>
              </li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#8E8E88]">Client Care</h3>
            <ul className="space-y-2.5 text-sm text-[#D8D8D2]">
              <li>
                <button type="button" onClick={() => navigate('about')} className="hover:text-white transition-colors cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('contact')} className="hover:text-white transition-colors cursor-pointer">
                  Contact Studio
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('account')} className="hover:text-white transition-colors cursor-pointer">
                  Track Order
                </button>
              </li>
              <li>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Support
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.supportEmail}`}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email Us
                </a>
              </li>
            </ul>
          </div>

          {/* Policies */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#8E8E88]">Policies &amp; Access</h3>
            <ul className="space-y-2.5 text-sm text-[#D8D8D2]">
              <li>
                <button type="button" onClick={() => navigate('shipping')} className="hover:text-white transition-colors cursor-pointer">
                  Shipping Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('returns')} className="hover:text-white transition-colors cursor-pointer">
                  Return &amp; Exchange Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('privacy')} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('terms')} className="hover:text-white transition-colors cursor-pointer">
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="inline-flex items-center gap-1.5 text-[#A6A29A] hover:text-white transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isAdmin ? 'Open Admin Dashboard' : 'Admin Portal'}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-[#262624] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8E8E88]">
          <p>&copy; {new Date().getFullYear()} MEN&apos;S WEAR. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a
              href={`https://instagram.com/${settings.instagramHandle.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              {settings.instagramHandle}
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Desk
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
