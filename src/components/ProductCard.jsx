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
  const showPrice = hasPhoto && product.price != null;
  const discountPct =
    showPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <article className="group bg-white rounded-sm border border-ivory-deep/80 overflow-hidden shadow-boutique hover:shadow-boutique-hover transition-all duration-300 flex flex-col h-full">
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
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.badge && (
            <span className="inline-block px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold bg-maroon text-ivory rounded-sm shadow-sm">
              {product.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span className="inline-block px-2 py-0.5 text-[10px] font-semibold bg-ivory/95 text-maroon border border-gold/40 rounded-sm w-fit">
              {discountPct}% OFF
            </span>
          )}
        </div>

        {/* Action Buttons (Top Right) */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-all duration-200 ${
              wishlisted
                ? 'bg-maroon text-ivory'
                : 'bg-white/95 text-charcoal hover:bg-maroon hover:text-ivory'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label="Quick view product"
            className="w-9 h-9 rounded-full bg-white/95 text-charcoal hover:bg-gold hover:text-charcoal flex items-center justify-center shadow-sm transition-all duration-200 opacity-100 sm:opacity-0 sm:translate-x-2 sm:group-hover:opacity-100 sm:group-hover:translate-x-0"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {/* Subtle bottom stock notice */}
        {product.stock <= 2 && (
          <div className="absolute bottom-3 left-3 pointer-events-none">
            <span className="inline-block px-2.5 py-0.5 text-[10px] font-medium bg-charcoal/85 text-gold-light rounded-sm backdrop-blur-sm">
              Only {product.stock} left
            </span>
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] uppercase tracking-wider font-medium px-2 py-0.5 rounded-sm bg-gold-soft text-gold-dark border border-gold/25 truncate">
            {product.fabric}
          </span>
          <span className="flex items-center gap-0.5 text-xs text-charcoal-muted shrink-0">
            <Star className="w-3.5 h-3.5 fill-gold text-gold" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="font-serif text-[15px] sm:text-base font-medium text-charcoal hover:text-maroon transition-colors leading-snug line-clamp-2 mb-2"
        >
          {product.name}
        </Link>

        <div className="mt-auto">
          {showPrice && (
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-base font-semibold text-maroon">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-xs text-charcoal-light line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => addToCart(product, 1, true)}
            className="w-full py-2.5 px-3 rounded-sm border border-maroon text-maroon hover:bg-maroon hover:text-ivory text-xs font-medium tracking-wide uppercase flex items-center justify-center gap-2 transition-colors duration-200"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}
