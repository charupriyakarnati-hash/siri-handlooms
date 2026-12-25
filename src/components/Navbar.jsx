import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  User,
  ShoppingBag,
  Menu,
  X,
  ArrowRight,
} from 'lucide-react';
import LotusLogo from './LotusLogo';
import SafeImage from './SafeImage';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/products';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop All', to: '/shop' },
  { label: 'Sarees', to: '/shop?category=pochampally-ikkat' },
  { label: 'Dress Materials', to: '/shop?category=sico-dress-materials' },
  { label: 'Home Linen', to: '/shop?category=handloom-bedsheets' },
  { label: 'Our Story', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export default function Navbar() {
  const {
    products,
    cartCount,
    wishlist,
    user,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsAuthOpen,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        p.origin.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [query, products]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    setQuery('');
  };

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Announcement Bar */}
      <div className="bg-maroon text-ivory text-[11px] sm:text-xs py-2 px-4 text-center tracking-wide border-b border-gold/30">
        <span className="font-light">
          Free Shipping Across India on Orders Above <strong className="font-semibold text-gold-light">₹1,999</strong>
          <span className="mx-2 text-gold/70">|</span>
          Direct from Weavers to Your Wardrobe.
        </span>
      </div>

      {/* Main Sticky Navbar */}
      <nav
        className={`w-full transition-all duration-300 border-b ${
          scrolled
            ? 'bg-ivory/95 backdrop-blur-md border-ivory-deep shadow-boutique'
            : 'bg-ivory border-ivory-deep/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[72px] gap-4">
            {/* Left: Mobile menu button + Brand Logo */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="lg:hidden p-2 -ml-2 text-charcoal hover:text-maroon transition-colors"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

              <Link to="/" className="flex items-center gap-2.5 group shrink-0">
                <LotusLogo className="w-9 h-9 sm:w-10 sm:h-10 transition-transform duration-300 group-hover:scale-105" />
                <div className="leading-tight">
                  <span className="block font-serif text-lg sm:text-xl font-semibold tracking-wide text-maroon">
                    Siri Handlooms
                  </span>
                  <span className="hidden sm:block text-[9px] uppercase tracking-[0.22em] text-gold-dark font-medium">
                    Telangana Weaver Guild
                  </span>
                </div>
              </Link>
            </div>

            {/* Center: Desktop Menu Links */}
            <div className="hidden lg:flex items-center gap-6 xl:gap-7">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.label}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `nav-link-underline text-[13px] font-medium tracking-wide whitespace-nowrap transition-colors ${
                      isActive && !link.to.includes('?')
                        ? 'text-maroon active'
                        : 'text-charcoal hover:text-maroon'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>

            {/* Right: Search, Wishlist, Account, Cart */}
            <div className="flex items-center gap-1 sm:gap-2" ref={searchRef}>
              {/* Live Search Toggle */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  className="p-2 text-charcoal hover:text-maroon transition-colors rounded-full hover:bg-ivory-warm"
                  aria-label="Search products"
                >
                  {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
                </button>

                {searchOpen && (
                  <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[112px] sm:top-12 sm:w-96 bg-white border border-ivory-deep rounded-sm shadow-boutique-hover z-50 overflow-hidden animate-scale-in">
                    <form onSubmit={handleSearchSubmit} className="flex items-center border-b border-ivory-deep px-3">
                      <Search className="w-4 h-4 text-charcoal-light shrink-0" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search ikkat, cotton, silk, bedsheet..."
                        className="w-full py-3 px-2.5 text-sm text-charcoal focus:outline-none placeholder:text-charcoal-light/70"
                      />
                      {query && (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          className="text-charcoal-light hover:text-maroon p-1"
                          aria-label="Clear search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </form>

                    {!query.trim() ? (
                      <div className="p-4 bg-ivory/60">
                        <p className="text-[11px] uppercase tracking-widest text-charcoal-light font-medium mb-2.5">
                          Popular Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {['Double Ikkat', 'Cotton Saree', 'Sico', 'Raw Silk', 'Bedsheet', 'Maroon'].map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => setQuery(term)}
                              className="text-xs px-2.5 py-1 rounded-sm bg-white border border-ivory-deep text-charcoal hover:border-maroon hover:text-maroon transition-colors"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="max-h-80 overflow-y-auto divide-y divide-ivory-warm">
                        {searchResults.map((product) => (
                          <Link
                            key={product.id}
                            to={`/product/${product.id}`}
                            onClick={() => {
                              setSearchOpen(false);
                              setQuery('');
                            }}
                            className="flex items-center gap-3 p-3 hover:bg-ivory transition-colors group"
                          >
                            <SafeImage
                              src={product.images[0]}
                              alt={product.name}
                              className="w-12 h-14 object-cover rounded-sm shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-charcoal group-hover:text-maroon truncate">
                                {product.name}
                              </p>
                              <p className="text-xs text-charcoal-light truncate">
                                {product.fabric} · {product.color}
                              </p>
                              <p className="text-xs font-semibold text-maroon mt-0.5">
                                {formatINR(product.price)}
                              </p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-gold opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                          </Link>
                        ))}
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full py-2.5 text-xs font-medium text-maroon bg-ivory-warm/60 hover:bg-ivory-warm transition-colors"
                        >
                          View all results for “{query}”
                        </button>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-sm text-charcoal-muted">
                        No weaves found matching “{query}”. Try searching for <em>Ikkat</em> or <em>Cotton</em>.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Wishlist */}
              <button
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                className="relative p-2 text-charcoal hover:text-maroon transition-colors rounded-full hover:bg-ivory-warm"
                aria-label="Open wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-charcoal text-[10px] font-bold flex items-center justify-center shadow-sm">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Account / Login */}
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className="relative p-2 text-charcoal hover:text-maroon transition-colors rounded-full hover:bg-ivory-warm flex items-center gap-1"
                aria-label="Account and orders"
              >
                <User className="w-5 h-5" />
                {user && (
                  <span className="hidden xl:inline text-xs font-medium text-maroon max-w-[70px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                )}
              </button>

              {/* Cart */}
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 text-charcoal hover:text-maroon transition-colors rounded-full hover:bg-ivory-warm"
                aria-label="Open shopping cart"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-maroon text-ivory text-[10px] font-bold flex items-center justify-center shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-ivory-deep bg-ivory shadow-boutique animate-fade-in">
            <div className="px-4 py-4 space-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 text-sm font-medium text-charcoal hover:text-maroon hover:bg-ivory-warm rounded-sm transition-colors"
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-3 mt-3 border-t border-ivory-deep flex items-center justify-between px-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsAuthOpen(true);
                  }}
                  className="text-xs font-medium text-maroon"
                >
                  {user ? `Signed in as ${user.name}` : 'Sign In / My Orders'}
                </button>
                <Link
                  to="/cart"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-medium text-charcoal-muted hover:text-maroon"
                >
                  View Cart ({cartCount})
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
