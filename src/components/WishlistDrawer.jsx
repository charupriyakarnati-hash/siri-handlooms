import React from 'react';
import { Link } from 'react-router-dom';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SafeImage from './SafeImage';
import { formatINR } from '../data/products';

export default function WishlistDrawer() {
  const {
    isWishlistOpen,
    setIsWishlistOpen,
    wishlistProducts,
    toggleWishlist,
    addToCart,
  } = useStore();

  if (!isWishlistOpen) return null;

  return (
    <div className="fixed inset-0 z-[85] flex justify-end">
      <div
        className="fixed inset-0 bg-charcoal/50 backdrop-blur-[2px] animate-fade-in"
        onClick={() => setIsWishlistOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-ivory h-full shadow-2xl flex flex-col animate-slide-in-right border-l border-gold/30">
        <div className="px-5 py-4 bg-white border-b border-ivory-deep flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-maroon fill-maroon/15" />
            <h2 className="font-serif text-lg text-charcoal">
              Saved Wishlist
              <span className="text-sm font-sans text-charcoal-light ml-1.5">
                ({wishlistProducts.length})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            className="p-1.5 rounded-full text-charcoal-muted hover:text-maroon hover:bg-ivory-warm transition-colors"
            aria-label="Close wishlist"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {wishlistProducts.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-20 h-20 rounded-full bg-ivory-warm flex items-center justify-center mb-4">
              <Heart className="w-9 h-9 text-gold" />
            </div>
            <h3 className="font-serif text-xl text-charcoal mb-2">No favourites yet</h3>
            <p className="text-sm text-charcoal-muted mb-6 max-w-xs">
              Tap the heart icon on any saree, dress set, or bedsheet to keep it saved for later.
            </p>
            <Link
              to="/shop"
              onClick={() => setIsWishlistOpen(false)}
              className="btn-primary"
            >
              Browse Handlooms
            </Link>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-ivory-deep">
            {wishlistProducts.map((product) => (
              <div key={product.id} className="py-4 flex gap-3.5 first:pt-0">
                <Link
                  to={`/product/${product.id}`}
                  onClick={() => setIsWishlistOpen(false)}
                  className="w-20 h-24 rounded-sm overflow-hidden bg-ivory-warm shrink-0 border border-ivory-deep"
                >
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${product.id}`}
                        onClick={() => setIsWishlistOpen(false)}
                        className="font-serif text-sm font-medium text-charcoal hover:text-maroon line-clamp-2 leading-snug"
                      >
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product)}
                        aria-label="Remove from wishlist"
                        className="text-charcoal-light hover:text-maroon p-0.5 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs font-semibold text-maroon mt-1">
                      {formatINR(product.price)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(product, 1, true);
                      setIsWishlistOpen(false);
                    }}
                    className="mt-2 py-1.5 px-3 rounded-sm bg-maroon text-ivory hover:bg-maroon-dark text-xs font-medium inline-flex items-center justify-center gap-1.5 w-fit transition-colors"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Move to Bag
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
