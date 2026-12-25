import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Heart,
  ShoppingBag,
  Zap,
  MessageCircle,
  MapPin,
  ShieldCheck,
  Truck,
  ChevronDown,
  Plus,
  Minus,
  Check,
  ArrowLeft,
} from 'lucide-react';
import SafeImage from '../components/SafeImage';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { PRODUCTS, formatINR, buildWhatsAppUrl } from '../data/products';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, addToCart, toggleWishlist, isWishlisted } = useStore();

  const product = products.find((p) => p.id === id) || products[0] || PRODUCTS[0];
  const variants = product.variants?.length ? product.variants : [];
  const [selectedVariantId, setSelectedVariantId] = useState(
    () => (variants.find((v) => v.isDefault) || variants[0])?.id || null
  );
  const [selectedImg, setSelectedImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isZooming, setIsZooming] = useState(false);
  const [openAccordion, setOpenAccordion] = useState('shipping');

  useEffect(() => {
    setSelectedImg(0);
    setQty(1);
    const def = product.variants?.find((v) => v.isDefault) || product.variants?.[0];
    setSelectedVariantId(def?.id || null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id, product.id]);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0] || null;
  const activePrice = activeVariant?.priceInr ?? product.price;
  const activeOriginalPrice = activeVariant?.originalPriceInr ?? product.originalPrice;
  const activeSku = activeVariant?.sku ?? product.sku;
  const activeFabric = activeVariant?.fabric ?? product.fabric;
  const activeLength = activeVariant?.length ?? product.length;
  const activeStock = activeVariant?.stockQty ?? product.stock;

  const wishlisted = isWishlisted(product.id);
  const discountPct =
    activeOriginalPrice > activePrice
      ? Math.round(((activeOriginalPrice - activePrice) / activeOriginalPrice) * 100)
      : 0;

  const relatedProducts = products.filter(
    (p) => p.id !== product.id && (p.category === product.category || p.isBestSeller)
  ).slice(0, 4);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  const handleBuyNow = () => {
    addToCart(product, qty, false, activeVariant);
    navigate('/checkout');
  };

  const whatsappMessage = `Namaste Siri Handlooms! I am interested in ordering:\n\n• Product: ${product.name}\n• SKU: ${activeSku}\n• Price: ${formatINR(activePrice)}\n• Quantity: ${qty}\n\nPlease share availability & dispatch details.`;

  return (
    <div className="bg-ivory min-h-screen">
      {/* Breadcrumb */}
      <div className="border-b border-ivory-deep bg-white/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-charcoal-light">
          <div className="flex items-center gap-2 overflow-hidden">
            <Link to="/" className="hover:text-maroon">Home</Link>
            <span>/</span>
            <Link to="/shop" className="hover:text-maroon">Shop</Link>
            <span>/</span>
            <Link to={`/shop?category=${product.category}`} className="hover:text-maroon truncate">
              {product.categoryLabel}
            </Link>
            <span>/</span>
            <span className="text-charcoal font-medium truncate">{product.name}</span>
          </div>
          <Link
            to="/shop"
            className="hidden sm:inline-flex items-center gap-1 text-maroon font-medium hover:text-gold-dark shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Shop
          </Link>
        </div>
      </div>

      {/* Main Product Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Left: Image Gallery with Hover Zoom */}
          <div className="lg:col-span-6 space-y-4">
            <div
              className="relative aspect-[4/5] rounded-sm overflow-hidden bg-ivory-warm border border-ivory-deep shadow-boutique cursor-zoom-in"
              onMouseEnter={() => setIsZooming(true)}
              onMouseLeave={() => setIsZooming(false)}
              onMouseMove={handleMouseMove}
            >
              <div
                className="w-full h-full transition-transform duration-150 ease-out"
                style={{
                  transform: isZooming ? 'scale(1.6)' : 'scale(1)',
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                }}
              >
                <SafeImage
                  src={product.images[selectedImg] || product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  loading="eager"
                />
              </div>
              {product.badge && (
                <span className="absolute top-4 left-4 px-3 py-1 text-[10px] uppercase tracking-wider font-semibold bg-maroon text-ivory rounded-sm shadow-sm pointer-events-none">
                  {product.badge}
                </span>
              )}
              <span className="hidden sm:inline-block absolute bottom-3 right-3 px-2.5 py-1 text-[10px] bg-charcoal/70 text-ivory rounded-sm backdrop-blur-sm pointer-events-none">
                Hover to zoom
              </span>
            </div>

            {/* Thumbnail Selector */}
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() => setSelectedImg(i)}
                  className={`w-20 h-24 rounded-sm overflow-hidden shrink-0 border-2 transition-all ${
                    selectedImg === i
                      ? 'border-maroon shadow-sm'
                      : 'border-ivory-deep opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} thumbnail ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Details */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              <span className="text-[11px] uppercase tracking-wider font-semibold px-2.5 py-1 rounded-sm bg-gold-soft text-gold-dark border border-gold/30">
                {activeFabric}
              </span>
              <span className="text-xs text-charcoal-light">SKU: {activeSku}</span>
              <span
                className={`ml-auto text-xs font-semibold px-2.5 py-0.5 rounded-sm ${
                  activeStock <= 0
                    ? 'bg-red-100 text-red-700'
                    : activeStock <= 2
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-green-100 text-green-800'
                }`}
              >
                {activeStock <= 0
                  ? 'Sold Out'
                  : activeStock <= 2
                  ? `Only ${activeStock} left in loom stock`
                  : `${activeStock} In Stock — Ready to Dispatch`}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight mb-3">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.round(product.rating) ? 'fill-gold text-gold' : 'text-ivory-deep'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-charcoal">
                {product.rating.toFixed(1)}
              </span>
              <span className="text-xs text-charcoal-light">
                ({product.reviewCount} verified buyer reviews)
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-3 pb-5 mb-5 border-b border-ivory-deep">
              <span className="text-3xl font-semibold text-maroon">
                {formatINR(activePrice)}
              </span>
              {activeOriginalPrice > activePrice && (
                <>
                  <span className="text-base text-charcoal-light line-through">
                    {formatINR(activeOriginalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-sm">
                    Save {discountPct}%
                  </span>
                </>
              )}
              <span className="text-xs text-charcoal-light ml-auto">Inclusive of all taxes</span>
            </div>

            {/* Variant Picker (when multiple SKUs exist in PostgreSQL) */}
            {variants.length > 1 && (
              <div className="mb-5">
                <p className="text-xs uppercase tracking-wider font-semibold text-charcoal mb-2">
                  Select Finishing / Variant
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {variants.map((v) => {
                    const selected = v.id === activeVariant?.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQty(1);
                        }}
                        className={`text-left p-3 rounded-sm border transition-all ${
                          selected
                            ? 'border-maroon bg-maroon-soft text-maroon'
                            : 'border-ivory-deep bg-white text-charcoal hover:border-gold'
                        }`}
                      >
                        <p className="text-xs font-semibold truncate">{v.sku}</p>
                        <p className="text-[11px] text-charcoal-muted truncate mt-0.5">
                          {v.length.includes('Fall & Pico') ? 'With Fall & Pico Done' : 'Standard Unfinished'}
                        </p>
                        <p className="text-xs font-semibold mt-1">
                          {formatINR(v.priceInr)} ·{' '}
                          <span className={v.stockQty <= 2 ? 'text-amber-700' : 'text-green-700'}>
                            {v.stockQty > 0 ? `${v.stockQty} left` : 'Out of stock'}
                          </span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="text-sm sm:text-[15px] text-charcoal-muted leading-relaxed mb-5">
              {product.description}
            </p>

            {/* Highlights */}
            <ul className="space-y-1.5 mb-6">
              {product.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-charcoal">
                  <Check className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Spec Table */}
            <div className="bg-white border border-ivory-deep rounded-sm divide-y divide-ivory-warm mb-6 text-xs sm:text-sm">
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-charcoal-light">Fabric</span>
                <span className="font-medium text-charcoal text-right">{activeFabric}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-charcoal-light">Dimensions / Length</span>
                <span className="font-medium text-charcoal text-right">{activeLength}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-charcoal-light">Color</span>
                <span className="font-medium text-charcoal text-right inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-3 rounded-full border border-charcoal/20"
                    style={{ backgroundColor: product.colorHex }}
                  />
                  {product.color}
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-charcoal-light">Care Instructions</span>
                <span className="font-medium text-charcoal text-right max-w-xs">{product.care}</span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-charcoal-light">Weave Origin</span>
                <span className="font-medium text-charcoal text-right inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-maroon" /> {product.origin}
                </span>
              </div>
              <div className="flex justify-between gap-4 px-4 py-2.5">
                <span className="text-charcoal-light">Approx. Weight</span>
                <span className="font-medium text-charcoal text-right">{product.weight}</span>
              </div>
            </div>

            {/* Qty & Action Buttons */}
            <div className="space-y-3 mb-7">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-ivory-deep rounded-sm bg-white h-12">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-3.5 text-charcoal-muted hover:text-maroon"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-semibold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(product.stock, 5), q + 1))}
                    aria-label="Increase quantity"
                    className="px-3.5 text-charcoal-muted hover:text-maroon"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeStock <= 0}
                  onClick={() => addToCart(product, qty, true, activeVariant)}
                  className="btn-primary flex-1 h-12"
                >
                  <ShoppingBag className="w-4 h-4" /> {activeStock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label="Add to wishlist"
                  className={`h-12 w-12 rounded-sm border flex items-center justify-center transition-colors shrink-0 ${
                    wishlisted
                      ? 'border-maroon bg-maroon text-ivory'
                      : 'border-ivory-deep bg-white text-charcoal hover:border-maroon hover:text-maroon'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${wishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button type="button" onClick={handleBuyNow} className="btn-gold h-12 font-semibold">
                  <Zap className="w-4 h-4" /> Buy Now
                </button>
                <a
                  href={buildWhatsAppUrl(whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#25D366] hover:bg-[#1FB858] text-white h-12 px-5 text-sm font-medium tracking-wide transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> Order on WhatsApp
                </a>
              </div>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-2 gap-3 text-xs text-charcoal-muted mb-7">
              <div className="flex items-center gap-2 bg-white border border-ivory-deep rounded-sm px-3 py-2.5">
                <Truck className="w-4 h-4 text-maroon shrink-0" />
                <span>Free shipping above ₹1,999</span>
              </div>
              <div className="flex items-center gap-2 bg-white border border-ivory-deep rounded-sm px-3 py-2.5">
                <ShieldCheck className="w-4 h-4 text-maroon shrink-0" />
                <span>100% Authentic Handloom</span>
              </div>
            </div>

            {/* Accordions */}
            <div className="border-t border-ivory-deep divide-y divide-ivory-deep">
              {[
                {
                  key: 'shipping',
                  title: 'Shipping & Dispatch Information',
                  content:
                    'Dispatched within 24–48 business hours from our Telangana studio in breathable muslin care bags. Free insured Pan-India delivery on orders above ₹1,999 (otherwise flat ₹99). Typical delivery: 3–5 business days in metros, 5–7 days elsewhere.',
                },
                {
                  key: 'returns',
                  title: 'Return & Exchange Policy',
                  content:
                    'Enjoy a 7-day easy exchange for damaged, defective, or incorrectly dispatched pieces. Items must remain unused with tags and original weave folds intact. Please note that subtle weave variations are authentic signatures of genuine handloom work.',
                },
                {
                  key: 'care',
                  title: 'Weave Care & Preservation',
                  content: `${product.care} Avoid spraying perfume directly onto silk or zari borders, and air dry in shade away from harsh afternoon sunlight.`,
                },
              ].map((acc) => (
                <div key={acc.key}>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === acc.key ? '' : acc.key)}
                    className="w-full py-4 flex items-center justify-between text-left font-serif text-base text-charcoal hover:text-maroon transition-colors"
                  >
                    <span>{acc.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gold-dark transition-transform ${
                        openAccordion === acc.key ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openAccordion === acc.key && (
                    <p className="pb-4 text-xs sm:text-sm text-charcoal-muted leading-relaxed">
                      {acc.content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* You May Also Like */}
      <section className="bg-ivory-warm/60 border-t border-ivory-deep py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-1.5">
              Curated For You
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-charcoal">
              You May Also Like
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
