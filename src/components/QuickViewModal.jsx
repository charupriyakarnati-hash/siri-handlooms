import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Heart, Star, MapPin, Plus, Minus, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from './SafeImage';
import { formatINR } from '../data/products';

export default function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  const [selectedImg, setSelectedImg] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setSelectedImg(0);
    setQty(1);
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const p = quickViewProduct;
  const wishlisted = isWishlisted(p.id);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-[2px] animate-fade-in"
      onClick={() => setQuickViewProduct(null)}
    >
      <div
        className="bg-ivory border border-gold/30 rounded-sm max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl grid grid-cols-1 md:grid-cols-2 relative animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 border border-ivory-deep flex items-center justify-center text-charcoal hover:text-maroon transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Image gallery */}
        <div className="bg-ivory-warm p-4 sm:p-5 flex flex-col gap-3">
          <div className="aspect-[4/5] rounded-sm overflow-hidden bg-white border border-ivory-deep">
            <SafeImage
              src={p.images[selectedImg] || p.images[0]}
              alt={p.name}
              className="w-full h-full object-cover"
            />
          </div>
          {p.images.length > 1 && (
            <div className="flex gap-2">
              {p.images.map((img, i) => (
                <button
                  key={img + i}
                  type="button"
                  onClick={() => setSelectedImg(i)}
                  className={`w-16 h-16 rounded-sm overflow-hidden border-2 transition-all ${
                    selectedImg === i ? 'border-maroon' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img} alt={`${p.name} view ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info */}
        <div className="p-6 sm:p-8 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-sm bg-gold-soft text-gold-dark border border-gold/30">
              {p.fabric}
            </span>
            <span className="text-[11px] text-charcoal-light">SKU: {p.sku}</span>
          </div>

          <h2 className="font-serif text-2xl text-charcoal leading-snug mb-2">{p.name}</h2>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, idx) => (
                <Star
                  key={idx}
                  className={`w-3.5 h-3.5 ${
                    idx < Math.round(p.rating) ? 'fill-gold text-gold' : 'text-ivory-deep'
                  }`}
                />
              ))}
              <span className="text-xs text-charcoal-muted ml-1">({p.reviewCount} reviews)</span>
            </div>
            <span
              className={`text-xs font-medium ${
                p.stock <= 2 ? 'text-amber-700' : 'text-green-700'
              }`}
            >
              {p.stock <= 2 ? `Only ${p.stock} left` : 'In Stock'}
            </span>
          </div>

          <div className="flex items-baseline gap-2.5 mb-4">
            <span className="text-2xl font-semibold text-maroon">{formatINR(p.price)}</span>
            {p.originalPrice > p.price && (
              <span className="text-sm text-charcoal-light line-through">
                {formatINR(p.originalPrice)}
              </span>
            )}
            <span className="text-[11px] text-charcoal-light">Inclusive of GST</span>
          </div>

          <p className="text-sm text-charcoal-muted leading-relaxed mb-5">{p.description}</p>

          <div className="text-xs space-y-1.5 border-y border-ivory-deep py-3.5 mb-5">
            <div className="flex justify-between gap-2">
              <span className="text-charcoal-light">Length / Size</span>
              <span className="text-charcoal font-medium text-right">{p.length}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-charcoal-light">Origin</span>
              <span className="text-charcoal font-medium text-right inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-maroon" /> {p.origin}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center border border-ivory-deep rounded-sm bg-white h-11">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 text-charcoal-muted hover:text-maroon"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3 text-sm font-semibold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(p.stock, 5), q + 1))}
                className="px-3 text-charcoal-muted hover:text-maroon"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                addToCart(p, qty, true);
                setQuickViewProduct(null);
              }}
              className="btn-primary flex-1 h-11"
            >
              <ShoppingBag className="w-4 h-4" /> Add to Cart
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(p)}
              aria-label="Toggle wishlist"
              className={`h-11 w-11 rounded-sm border flex items-center justify-center transition-colors ${
                wishlisted
                  ? 'border-maroon bg-maroon text-ivory'
                  : 'border-ivory-deep bg-white text-charcoal hover:border-maroon hover:text-maroon'
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          <Link
            to={`/product/${p.id}`}
            onClick={() => setQuickViewProduct(null)}
            className="mt-auto inline-flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-maroon hover:text-gold-dark transition-colors pt-2"
          >
            View Full Product Details <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
