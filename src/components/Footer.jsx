import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  Instagram,
  Facebook,
  Youtube,
  MessageCircle,
  Send,
  Check,
} from 'lucide-react';
import LotusLogo from './LotusLogo';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../data/products';

const STORE_PHONE_DISPLAY = '+91 95817 47958';
const STORE_PHONE_TEL = '+919581747958';
const STORE_WHATSAPP_NUMBER = '919581747958';
const STORE_EMAIL = 'charupriyakarnati@gmail.com';

export default function Footer() {
  const { setActivePolicy, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'info');
      return;
    }
    setSubscribed(true);
    setEmail('');
    showToast('Welcome to the Siri Handlooms family! Use code SIRI10 for 10% off.');
  };

  const buildStoreWhatsApp = (text) =>
    `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}` ||
    buildWhatsAppUrl(text);

  return (
    <footer className="bg-[#231917] text-ivory/90 border-t-2 border-gold/50">
      {/* Newsletter Strip */}
      <div className="border-b border-ivory/10 bg-[#2C1E1B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold font-medium mb-1">
              From Our Looms To Your Inbox
            </p>
            <h3 className="font-serif text-xl sm:text-2xl text-ivory">
              Receive 10% Off Your First Handloom Piece
            </h3>
            <p className="text-xs sm:text-sm text-ivory/70 mt-1">
              Early access to limited double-ikkat drops, weaver stories, and festive edits.
            </p>
          </div>

          <form onSubmit={handleNewsletter} className="w-full md:w-auto flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="sm:w-72 rounded-sm border border-ivory/20 bg-white/10 px-4 py-2.5 text-sm text-ivory placeholder:text-ivory/50 focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              className="btn-gold whitespace-nowrap"
            >
              {subscribed ? (
                <>
                  <Check className="w-4 h-4" /> Subscribed
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Subscribe
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand column */}
        <div>
          <Link to="/" className="flex items-center gap-2.5 mb-4">
            <LotusLogo className="w-10 h-10" darkBg />
            <div>
              <span className="block font-serif text-xl text-ivory tracking-wide">
                Siri Handlooms
              </span>
              <span className="block text-[9px] uppercase tracking-[0.22em] text-gold">
                Telangana Heritage
              </span>
            </div>
          </Link>
          <p className="text-xs sm:text-sm text-ivory/70 leading-relaxed mb-5">
            Preserving generations of Pochampally Ikkat, pure Telangana cotton, and raw silk weaving — curated straight from master weaver families to your wardrobe.
          </p>
          <div className="flex items-center gap-3">
            {[
              { icon: Instagram, label: 'Instagram', href: 'https://instagram.com' },
              { icon: Facebook, label: 'Facebook', href: 'https://facebook.com' },
              { icon: Youtube, label: 'YouTube', href: 'https://youtube.com' },
              {
                icon: MessageCircle,
                label: 'WhatsApp',
                href: buildStoreWhatsApp('Namaste Siri Handlooms! I would like to inquire about your handloom collection.'),
              },
            ].map(({ icon: Icon, label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="w-9 h-9 rounded-full border border-ivory/20 flex items-center justify-center text-ivory/80 hover:border-gold hover:text-gold transition-colors"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        {/* Quick Links & Categories */}
        <div>
          <h4 className="font-serif text-base text-gold mb-4 tracking-wide">Collections</h4>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li>
              <Link to="/shop?category=pochampally-ikkat" className="hover:text-gold transition-colors">
                Pochampally Ikkat Sarees
              </Link>
            </li>
            <li>
              <Link to="/shop?category=cotton-sarees" className="hover:text-gold transition-colors">
                Handloom Cotton Sarees
              </Link>
            </li>
            <li>
              <Link to="/shop?category=sico-dress-materials" className="hover:text-gold transition-colors">
                Sico Dress Materials
              </Link>
            </li>
            <li>
              <Link to="/shop?category=raw-silk-dress-materials" className="hover:text-gold transition-colors">
                Raw Silk Dress Materials
              </Link>
            </li>
            <li>
              <Link to="/shop?category=handloom-bedsheets" className="hover:text-gold transition-colors">
                Handloom Cotton Bedsheets
              </Link>
            </li>
            <li>
              <Link to="/shop" className="hover:text-gold transition-colors">
                Shop All Handlooms
              </Link>
            </li>
          </ul>
        </div>

        {/* Customer Care & Quick Links */}
        <div>
          <h4 className="font-serif text-base text-gold mb-4 tracking-wide">Customer Care</h4>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li>
              <Link to="/about" className="hover:text-gold transition-colors">
                Our Story &amp; Weavers
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-gold transition-colors">
                Contact Us
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy('shipping')}
                className="hover:text-gold transition-colors text-left"
              >
                Shipping Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy('returns')}
                className="hover:text-gold transition-colors text-left"
              >
                Return &amp; Exchange Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy('privacy')}
                className="hover:text-gold transition-colors text-left"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setActivePolicy('terms')}
                className="hover:text-gold transition-colors text-left"
              >
                Terms &amp; Conditions
              </button>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h4 className="font-serif text-base text-gold mb-4 tracking-wide">Visit &amp; Contact</h4>
          <ul className="space-y-3.5 text-sm text-ivory/75">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                Plot No. 42, Weaver’s Co-op Enclave,<br />
                Bhoodan Pochampally, Yadadri Bhuvanagiri,<br />
                Telangana — 508284, India
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-gold shrink-0" />
              <a href={`tel:${STORE_PHONE_TEL}`} className="hover:text-gold transition-colors">
                {STORE_PHONE_DISPLAY}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-gold shrink-0" />
              <a
                href={buildStoreWhatsApp('Namaste! I have a question about Siri Handlooms.')}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-gold transition-colors"
              >
                WhatsApp: {STORE_PHONE_DISPLAY}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-gold shrink-0" />
              <a href={`mailto:${STORE_EMAIL}`} className="hover:text-gold transition-colors">
                {STORE_EMAIL}
              </a>
            </li>
          </ul>
          <p className="text-[11px] text-ivory/50 mt-4">
            Studio Hours: Mon – Sat, 10:00 AM – 7:00 PM IST
          </p>
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="border-t border-ivory/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ivory/55">
          <p>© {new Date().getFullYear()} Siri Handlooms. Handcrafted with pride in Telangana, India.</p>
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 rounded-sm border border-gold/30 text-gold text-[10px] tracking-wider uppercase">
              Handloom Mark
            </span>
            <span className="px-2 py-0.5 rounded-sm border border-gold/30 text-gold text-[10px] tracking-wider uppercase">
              Silk Mark Trusted
            </span>
            <Link
              to="/admin"
              className="px-2 py-0.5 rounded-sm border border-ivory/25 text-ivory/75 hover:border-gold hover:text-gold text-[10px] tracking-wider uppercase transition-colors"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
