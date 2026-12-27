import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye, ShoppingBag, Star } from 'lucide-react';
import SafeImage from './SafeImage';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../data/products';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const wishlisted = isWishlisted(product.id);
  const imageSrc = product.images?.[0] || '';
  const [imgFailed, setImgFailed] = useState(!imageSrc);

  useEffect(() => {
    setImgFailed(!imageSrc);
  }, [imageSrc]);

  const hasPhoto = Boolean(imageSrc) && !imgFailed;
  const price = product.price ?? product.variants?.[0]?.priceInr ?? null;
  const originalPrice = product.originalPrice ?? product.variants?.[0]?.originalPriceInr ?? price;
  const showPrice = hasPhoto && price != null;
  const discountPct =
    showPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : 0;
  const fabricLabel = product.fabric || product.categoryLabel || 'Handloom';
  const ratingValue = typeof product.rating === 'number' ? product.rating.toFixed(1) : '4.8';

  return (
    <article className="group bg-white rounded-sm border border-ivory-deep/80 overflow-hidden shadow-boutique hover:shadow-boutique-hover transition-all duration-300 flex flex-col h-full min-w-0">
      {/* Image Container */}
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory-warm">
        <Link to={`/product/${product.id}`} className="block w-full h-full">
          <SafeImage
            src={imageSrc}
            alt={product.name}
            label={product.categoryLabel}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-col gap-1 pointer-events-none">
          {product.badge && (
            <span className="inline-block px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-semibold bg-maroon text-ivory rounded-sm shadow-sm">
              {product.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span className="inline-block px-1.5 py-0.5 sm:px-2 text-[9px] sm:text-[10px] font-semibold bg-ivory/95 text-maroon border border-gold/40 rounded-sm w-fit">
              {discountPct}% OFF
            </span>
          )}
        </div>

        {/* Action Buttons (Top Right) */}
        <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shadow-sm transition-all duration-200 ${
              wishlisted
                ? 'bg-maroon text-ivory'
                : 'bg-white/95 text-charcoal hover:bg-maroon hover:text-ivory'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view product"
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/95 text-charcoal hover:bg-gold hover:text-charcoal flex items-center justify-center shadow-sm transition-all duration-200 opacity-100 sm:opacity-0 sm:translate-x-2 sm:group-hover:opacity-100 sm:group-hover:translate-x-0"
          >
            <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Subtle bottom stock notice */}
        {product.stock != null && product.stock <= 2 && (
          <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 pointer-events-none">
            <span className="inline-block px-2 py-0.5 text-[9px] sm:text-[10px] font-medium bg-charcoal/85 text-gold-light rounded-sm backdrop-blur-sm">
              Only {product.stock} left
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-2.5 sm:p-4 flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1.5 mb-1 sm:mb-1.5">
          <span className="text-[9px] sm:text-[10px] uppercase tracking-wider font-medium px-1.5 py-0.5 sm:px-2 rounded-sm bg-gold-soft text-gold-dark border border-gold/25 truncate">
            {fabricLabel}
          </span>
          <span className="flex items-center gap-0.5 text-[11px] sm:text-xs text-charcoal-muted shrink-0">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-gold text-gold" />
            {ratingValue}
          </span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="font-serif text-[13px] sm:text-base font-medium text-charcoal hover:text-maroon transition-colors leading-snug line-clamp-2 mb-2"
        >
          {product.name}
        </Link>

        <div className="mt-auto">
          {showPrice && (
            <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 mb-2 sm:mb-3">
              <span className="text-sm sm:text-base font-semibold text-maroon">
                {formatINR(price)}
              </span>
              {originalPrice > price && (
                <span className="text-[11px] sm:text-xs text-charcoal-light line-through">
                  {formatINR(originalPrice)}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => addToCart({ ...product, price, originalPrice }, 1, true)}
            className="w-full py-2 sm:py-2.5 px-2 sm:px-3 rounded-sm border border-maroon text-maroon hover:bg-maroon hover:text-ivory text-[10px] sm:text-xs font-medium tracking-wide uppercase flex items-center justify-center gap-1.5 sm:gap-2 transition-colors duration-200 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Add to Cart</span>
          </button>
        </div>
      </div>
    </article>
  );
}
