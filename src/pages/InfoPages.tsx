import React, { useState } from 'react';
import { Mail, MessageCircle, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { IMG_HERO } from '../lib/catalog';
import { SmartImage } from '../components/SmartImage';

export const AboutPage: React.FC = () => {
  const { navigate } = useStore();
  return (
    <main className="bg-white">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#666663]">About MEN&apos;S WEAR</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.02] text-[#111111]">
              Built with restraint. Engineered to endure.
            </h1>
            <p className="text-sm sm:text-base text-[#444440] leading-relaxed">
              MEN&apos;S WEAR is an independent contemporary menswear label focused on disciplined silhouettes, heavyweight organic fabrics, and monochromatic versatility. We skip noisy logos and fast-fashion cycles in favor of enduring architectural garments cut in small seasonal studio runs.
            </p>
            <p className="text-sm sm:text-base text-[#444440] leading-relaxed">
              From our 500gsm brushed French terry hoodies to articulated nylon-cotton cargo trousers, every seam, rib collar, and metal zipper is specified for years of daily wear.
            </p>
            <button
              type="button"
              onClick={() => navigate('shop', { category: 'all' })}
              className="h-11 px-8 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Shop the Uniform
            </button>
          </div>
          <div className="lg:col-span-6 aspect-[4/3] bg-[#F1F1EF] overflow-hidden">
            <SmartImage src={IMG_HERO} alt="MEN'S WEAR Campaign" className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#E5E5E2] pt-12">
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#666663]">01</p>
            <h2 className="font-display text-2xl font-bold text-[#111111]">Heavyweight Mills</h2>
            <p className="text-sm text-[#666663] leading-relaxed">
              240–280gsm combed jersey tees and 460–500gsm fleece knit to hold structural drape wash after wash.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#666663]">02</p>
            <h2 className="font-display text-2xl font-bold text-[#111111]">Small Studio Runs</h2>
            <p className="text-sm text-[#666663] leading-relaxed">
              Controlled batch production cuts waste and preserves exacting fit tolerances across every colorway.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#666663]">03</p>
            <h2 className="font-display text-2xl font-bold text-[#111111]">Transparent Care</h2>
            <p className="text-sm text-[#666663] leading-relaxed">
              Direct WhatsApp support, reliable pan-India dispatch, and straightforward 7-day size exchanges.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, submitInquiry, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await submitInquiry({ name, email, subject, message });
    setBusy(false);
    showToast(res.message, res.ok ? 'success' : 'error');
    if (res.ok) {
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    }
  };

  const whatsappHref = `https://wa.me/${settings.whatsappNumber.replace(/[^0-9]/g, '')}`;

  return (
    <main className="bg-white min-h-[70vh] py-14 lg:py-20">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#666663]">Client Studio</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#111111]">Contact Us</h1>
          <p className="text-sm text-[#666663] leading-relaxed">
            Questions about sizing, dispatch status, exchanges, or bulk studio orders? Reach our team directly.
          </p>
          <div className="space-y-4 pt-2 text-sm text-[#111111]">
            <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-3 hover:underline">
              <Mail className="w-4 h-4 text-[#666663]" />
              {settings.supportEmail}
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:underline">
              <MessageCircle className="w-4 h-4 text-[#666663]" />
              WhatsApp Support (+{settings.whatsappNumber})
            </a>
            <div className="flex items-center gap-3 text-[#666663]">
              <MapPin className="w-4 h-4" />
              Mumbai Studio &middot; Mon–Sat, 10:00 AM – 7:00 PM IST
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 border border-[#E5E5E2] p-6 sm:p-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Subject (e.g. Sizing Inquiry, Order #MW-...)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full h-11 px-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
          />
          <textarea
            required
            rows={5}
            minLength={6}
            placeholder="How can we help?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3 border border-[#E5E5E2] text-sm focus:border-[#111111] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-11 px-8 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </main>
  );
};

interface PolicyPageProps {
  kind: 'privacy' | 'terms' | 'shipping' | 'returns';
}

export const PolicyPage: React.FC<PolicyPageProps> = ({ kind }) => {
  const { settings } = useStore();
  const content: Record<PolicyPageProps['kind'], { title: string; sections: { heading: string; body: string }[] }> = {
    privacy: {
      title: 'Privacy Policy',
      sections: [
        { heading: 'Information We Collect', body: 'When you sign in or place an order, we collect your name, email address, mobile number, and delivery address solely to process, ship, and support your order.' },
        { heading: 'Security & Access Control', body: 'Customer records and orders are protected by strict role-based security rules. Only you and authorized MEN\'S WEAR administrators can access your order information.' },
        { heading: 'Contact for Data Requests', body: `Email ${settings.supportEmail} to request deletion or updates to your saved profile data.` },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      sections: [
        { heading: 'Pricing & Availability', body: 'All listed prices are in Indian Rupees (INR) and inclusive of applicable taxes. Inventory is tracked per color and size and may sell out rapidly during studio drops.' },
        { heading: 'Order Verification', body: 'Online payments processed via Razorpay undergo strict server-side signature verification before confirmation. Cash on Delivery orders may be confirmed via phone or WhatsApp prior to dispatch.' },
        { heading: 'Intellectual Property', body: 'All photography, product designs, and brand copy belong exclusively to MEN\'S WEAR.' },
      ],
    },
    shipping: {
      title: 'Shipping Policy',
      sections: [
        { heading: 'Dispatch Window', body: 'Orders are packed and dispatched within 24–48 business hours from our studio warehouse.' },
        { heading: 'Shipping Charges', body: `Complimentary express shipping applies to orders above ₹${settings.freeShippingThreshold.toLocaleString('en-IN')}. Orders below this threshold carry a flat shipping fee of ₹${settings.flatShippingFee}.` },
        { heading: 'Delivery Timeline', body: 'Metro cities typically receive shipments within 2–4 business days; pan-India deliveries arrive within 4–7 business days.' },
      ],
    },
    returns: {
      title: 'Return & Exchange Policy',
      sections: [
        { heading: '7-Day Exchange Window', body: 'Unworn, unwashed garments with original tags intact may be exchanged for another size or returned within 7 days of delivery.' },
        { heading: 'How to Initiate', body: `Message our WhatsApp desk (+${settings.whatsappNumber}) or email ${settings.supportEmail} with your Order ID and preferred size.` },
        { heading: 'Refund Processing', body: 'Approved refunds for prepaid orders are issued back to the original payment method within 5–7 business days after inspection.' },
      ],
    },
  };

  const docData = content[kind];

  return (
    <main className="bg-white min-h-[65vh] py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="border-b border-[#E5E5E2] pb-6 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#666663]">MEN&apos;S WEAR Policy</p>
          <h1 className="font-display text-4xl font-bold text-[#111111]">{docData.title}</h1>
        </div>
        <div className="space-y-6">
          {docData.sections.map((s) => (
            <section key={s.heading} className="space-y-2">
              <h2 className="text-base font-semibold text-[#111111]">{s.heading}</h2>
              <p className="text-sm text-[#444440] leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
};
