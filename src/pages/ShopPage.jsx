import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, RotateCcw, Search } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import {
  CATEGORIES,
  FABRIC_OPTIONS,
  COLOR_OPTIONS,
  formatINR,
} from '../data/products';
import { useStore } from '../context/StoreContext';

const MAX_PRICE = 15000;

export default function ShopPage() {
  const { products: PRODUCTS } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE);
  const [selectedFabric, setSelectedFabric] = useState('All');
  const [selectedColor, setSelectedColor] = useState('All');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync URL query params when clicking nav links
  useEffect(() => {
    const urlCat = searchParams.get('category') || 'all';
    const urlQ = searchParams.get('q') || '';
    setSelectedCategory(urlCat);
    setSearchQuery(urlQ);
  }, [searchParams]);

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setMaxPrice(MAX_PRICE);
    setSelectedFabric('All');
    setSelectedColor('All');
    setSearchQuery('');
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (p.price > maxPrice) return false;
      if (selectedFabric !== 'All' && p.fabric !== selectedFabric) return false;
      if (selectedColor !== 'All' && p.color !== selectedColor) return false;
      if (
        q &&
        !(
          p.name.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.fabric.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q) ||
          p.origin.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price-asc':
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        list = [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
        break;
      default:
        list = [...list].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    }
    return list;
  }, [selectedCategory, maxPrice, selectedFabric, selectedColor, searchQuery, sortBy]);

  const activeCategoryObj = CATEGORIES.find((c) => c.id === selectedCategory);
  const hasActiveFilters =
    selectedCategory !== 'all' ||
    maxPrice < MAX_PRICE ||
    selectedFabric !== 'All' ||
    selectedColor !== 'All' ||
    searchQuery.trim() !== '';

  const FilterPanel = (
    <div className="space-y-6">
      {/* Search within shop */}
      <div>
        <label className="block text-xs uppercase tracking-widest font-semibold text-charcoal mb-2.5">
          Search Weaves
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-charcoal-light absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ikkat, silk, indigo..."
            className="input-boutique pl-9 py-2 text-xs"
          />
        </div>
      </div>

      {/* Category */}
      <div className="pt-4 border-t border-ivory-deep">
        <h3 className="text-xs uppercase tracking-widest font-semibold text-charcoal mb-3">
          Category
        </h3>
        <ul className="space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`w-full text-left px-3 py-2 rounded-sm text-sm transition-colors flex items-center justify-between ${
                selectedCategory === 'all'
                  ? 'bg-maroon text-ivory font-medium'
                  : 'text-charcoal-muted hover:bg-ivory-warm hover:text-maroon'
              }`}
            >
              <span>All Handlooms</span>
              <span className="text-xs opacity-75">{PRODUCTS.length}</span>
            </button>
          </li>
          {CATEGORIES.map((cat) => {
            const count = PRODUCTS.filter((p) => p.category === cat.id).length;
            return (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`w-full text-left px-3 py-2 rounded-sm text-sm transition-colors flex items-center justify-between ${
                    selectedCategory === cat.id
                      ? 'bg-maroon text-ivory font-medium'
                      : 'text-charcoal-muted hover:bg-ivory-warm hover:text-maroon'
                  }`}
                >
                  <span className="truncate pr-2">{cat.name}</span>
                  <span className="text-xs opacity-75 shrink-0">{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Price Range Slider */}
      <div className="pt-4 border-t border-ivory-deep">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs uppercase tracking-widest font-semibold text-charcoal">
            Max Price
          </h3>
          <span className="text-sm font-semibold text-maroon">{formatINR(maxPrice)}</span>
        </div>
        <input
          type="range"
          min={2000}
          max={MAX_PRICE}
          step={250}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full siri-slider"
          aria-label="Maximum price filter"
        />
        <div className="flex justify-between text-[11px] text-charcoal-light mt-1.5">
          <span>₹2,000</span>
          <span>₹15,000</span>
        </div>
      </div>

      {/* Fabric Type */}
      <div className="pt-4 border-t border-ivory-deep">
        <h3 className="text-xs uppercase tracking-widest font-semibold text-charcoal mb-3">
          Fabric Type
        </h3>
        <div className="flex flex-wrap gap-2">
          {FABRIC_OPTIONS.map((fab) => (
            <button
              key={fab}
              type="button"
              onClick={() => setSelectedFabric(fab)}
              className={`px-3 py-1.5 rounded-sm text-xs border transition-colors ${
                selectedFabric === fab
                  ? 'border-maroon bg-maroon text-ivory font-medium'
                  : 'border-ivory-deep bg-white text-charcoal-muted hover:border-gold hover:text-charcoal'
              }`}
            >
              {fab}
            </button>
          ))}
        </div>
      </div>

      {/* Color Swatches */}
      <div className="pt-4 border-t border-ivory-deep">
        <h3 className="text-xs uppercase tracking-widest font-semibold text-charcoal mb-3">
          Color Palette
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {COLOR_OPTIONS.map((c) => {
            const active = selectedColor === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelectedColor(c.name)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-xs transition-all ${
                  active
                    ? 'border-maroon bg-maroon-soft text-maroon font-medium'
                    : 'border-ivory-deep bg-white text-charcoal-muted hover:border-gold'
                }`}
              >
                {c.name === 'All' ? (
                  <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-maroon via-gold to-[#1B4965] shrink-0" />
                ) : (
                  <span
                    className="w-3 h-3 rounded-full border border-charcoal/20 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                )}
                <span className="truncate">{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider text-maroon border border-maroon/40 rounded-sm hover:bg-maroon-soft inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory">
      {/* Page Header Banner */}
      <section className="bg-ivory-warm border-b border-ivory-deep woven-pattern-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2">
            Siri Handlooms Catalog
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-charcoal mb-2">
            {activeCategoryObj ? activeCategoryObj.name : 'All Handloom Collections'}
          </h1>
          <p className="text-sm text-charcoal-muted max-w-xl mx-auto">
            {activeCategoryObj
              ? activeCategoryObj.tagline
              : 'Handwoven Pochampally Ikkat sarees, pure Telangana cottons, Sico & raw silk dress materials, and heirloom cotton bedsheets.'}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-ivory-deep">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-sm border border-maroon text-maroon text-xs font-medium bg-white"
            >
              <SlidersHorizontal className="w-4 h-4" /> Filters
            </button>
            <p className="text-sm text-charcoal-muted">
              Showing <strong className="text-charcoal">{filteredProducts.length}</strong> of{' '}
              {PRODUCTS.length} handcrafted pieces
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="sort-select" className="text-xs text-charcoal-light hidden sm:inline">
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-boutique w-auto py-2 pr-8 text-xs font-medium bg-white"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-[132px] bg-white border border-ivory-deep rounded-sm p-5 shadow-boutique">
              {FilterPanel}
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {filteredProducts.length === 0 ? (
              <div className="bg-white border border-ivory-deep rounded-sm p-12 text-center">
                <p className="font-serif text-2xl text-charcoal mb-2">
                  No weaves match your filters
                </p>
                <p className="text-sm text-charcoal-muted mb-6">
                  Try widening your price range or clearing a color/fabric filter to explore our full loom collection.
                </p>
                <button type="button" onClick={resetFilters} className="btn-primary">
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-[85] lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal/50 backdrop-blur-[2px]"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-ivory h-full shadow-2xl flex flex-col z-10 overflow-y-auto p-5">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-ivory-deep">
              <h2 className="font-serif text-lg text-maroon flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" /> Filter Collection
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 text-charcoal-muted hover:text-maroon"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
            <div className="mt-6 pt-4 border-t border-ivory-deep">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="btn-primary w-full"
              >
                Show {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
