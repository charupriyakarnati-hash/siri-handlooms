import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Award,
  HandHeart,
  ShieldCheck,
  Truck,
  Star,
  Instagram,
  Sparkles,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import SafeImage from '../components/SafeImage';
import {
  CATEGORIES,
  TESTIMONIALS,
  GALLERY_ITEMS,
  HERO_IMAGE,
} from '../data/products';
import { useStore } from '../context/StoreContext';

const WHY_CHOOSE = [
  {
    icon: Award,
    title: '100% Authentic Handloom',
    desc: 'GI-tagged Pochampally Ikkat, pure cotton & mulberry silk woven on wooden looms.',
  },
  {
    icon: HandHeart,
    title: 'Direct Weaver Pricing',
    desc: 'Fair wages to Telangana artisan families with zero middlemen markups.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Payments',
    desc: 'Encrypted UPI, Card, Net Banking, and convenient Cash on Delivery options.',
  },
  {
    icon: Truck,
    title: 'Pan-India Shipping',
    desc: 'Free insured delivery across India on orders above ₹1,999 in muslin care bags.',
  },
];

export default function HomePage() {
  const { products } = useStore();
  const bestSellers = products.filter((p) => p.isBestSeller);
  const carouselRef = useRef(null);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  const scrollCarousel = (dir) => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: dir === 'next' ? 320 : -320,
      behavior: 'smooth',
    });
  };

  const nextTestimonial = () =>
    setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length);
  const prevTestimonial = () =>
    setTestimonialIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);

  const visibleTestimonials = [
    TESTIMONIALS[testimonialIdx],
    TESTIMONIALS[(testimonialIdx + 1) % TESTIMONIALS.length],
    TESTIMONIALS[(testimonialIdx + 2) % TESTIMONIALS.length],
  ];

  return (
    <div className="bg-ivory">
      {/* 1. HERO BANNER */}
      <section className="relative min-h-[78vh] sm:min-h-[82vh] flex items-center overflow-hidden bg-[#241614]">
        <SafeImage
          src={HERO_IMAGE}
          alt="Authentic Pochampally Ikkat silk saree draped beside a wooden handloom"
          className="absolute inset-0 w-full h-full object-cover object-center sm:object-[65%_center]"
          loading="eager"
        />
        {/* Luxury editorial gradient scrim for sharp text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#1E1311]/92 via-[#2A1916]/68 to-[#2A1916]/20" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ivory/25 to-transparent pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <div className="max-w-xl animate-fade-in-up">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-sm bg-gold/20 border border-gold/50 text-gold-light text-[11px] uppercase tracking-[0.22em] font-medium mb-6 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" /> Woven in Telangana
            </span>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] font-medium text-ivory leading-[1.12] tracking-tight mb-5">
              Authentic Handloom Heritage by{' '}
              <span className="text-gold-light italic font-normal">Siri Handlooms</span>
            </h1>

            <p className="text-sm sm:text-base text-ivory/85 leading-relaxed mb-8 max-w-lg font-light">
              Handcrafted Pochampally Ikkat, Cotton, and Silk straight from the looms of Telangana — blending timeless heritage with effortless modern elegance.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link to="/shop" className="btn-gold px-8 py-3.5 text-sm font-semibold">
                Shop Collection <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-ivory/60 px-7 py-3.5 text-sm font-medium tracking-wide text-ivory hover:bg-ivory hover:text-maroon transition-colors"
              >
                Explore Our Craft
              </Link>
            </div>

            <div className="mt-10 pt-6 border-t border-ivory/20 flex flex-wrap gap-8 text-ivory/90">
              <div>
                <p className="font-serif text-2xl text-gold-light">120+</p>
                <p className="text-[11px] uppercase tracking-wider text-ivory/70">Master Weavers</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-gold-light">100%</p>
                <p className="text-[11px] uppercase tracking-wider text-ivory/70">Handwoven Pure Yarns</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-gold-light">18K+</p>
                <p className="text-[11px] uppercase tracking-wider text-ivory/70">Happy Patrons</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORY GRID (5 DISTINCT CARDS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2">
            Curated Weaves
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal mb-3">
            Shop by Category
          </h2>
          <div className="w-16 h-0.5 bg-gold mx-auto mb-3" />
          <p className="text-sm text-charcoal-muted">
            From heirloom Pochampally Double Ikkat silks to breathable pure cotton bedsheets — discover every handloom craft under one roof.
          </p>
        </div>

        {/* Asymmetric 5-card luxury boutique layout */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.id}`}
              className="group relative aspect-[3/4] sm:aspect-[4/5] lg:aspect-[3/4] rounded-sm overflow-hidden shadow-boutique border border-ivory-deep"
            >
              <SafeImage
                src={cat.image}
                alt={cat.name}
                label={cat.shortName}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1F1210]/90 via-[#1F1210]/25 to-transparent transition-opacity duration-300" />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-ivory">
                <p className="text-[10px] uppercase tracking-[0.2em] text-gold-light font-medium mb-1">
                  {cat.count}
                </p>
                <h3 className="font-serif text-lg leading-snug group-hover:text-gold-light transition-colors">
                  {cat.name}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-ivory/90 group-hover:gap-2 transition-all">
                  Explore <ArrowRight className="w-3.5 h-3.5 text-gold-light" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. BEST SELLERS / FEATURED PRODUCTS */}
      <section className="bg-ivory-warm/70 border-y border-ivory-deep py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2">
                Most Loved Heirloom Pieces
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
                Best Sellers
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollCarousel('prev')}
                  aria-label="Scroll previous"
                  className="w-10 h-10 rounded-full border border-ivory-deep bg-white text-charcoal hover:border-maroon hover:text-maroon flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel('next')}
                  aria-label="Scroll next"
                  className="w-10 h-10 rounded-full border border-ivory-deep bg-white text-charcoal hover:border-maroon hover:text-maroon flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <Link
                to="/shop"
                className="text-xs font-semibold uppercase tracking-wider text-maroon hover:text-gold-dark inline-flex items-center gap-1.5 transition-colors"
              >
                View All Products <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Horizontal scrollable boutique row on mobile/desktop + smooth snap */}
          <div
            ref={carouselRef}
            className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
          >
            {bestSellers.map((product) => (
              <div
                key={product.id}
                className="w-[78vw] sm:w-[46vw] md:w-[30vw] lg:w-[calc(25%-15px)] shrink-0 snap-start"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. OUR CRAFTSMANSHIP / ABOUT SPLIT SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 relative">
            <div className="aspect-[4/3] sm:aspect-[5/4] rounded-sm overflow-hidden shadow-boutique-hover border border-gold/30">
              <SafeImage
                src="/images/craft-loom.jpg"
                alt="Master handloom weaver working on maroon and gold silk threads in Telangana"
                label="Telangana Pit Loom"
                className="w-full h-full object-cover"
              />
            </div>
            {/* Decorative floating badge */}
            <div className="hidden sm:block absolute -bottom-6 -right-6 bg-maroon text-ivory p-5 rounded-sm shadow-boutique-hover border border-gold/50 max-w-[220px]">
              <p className="font-serif text-3xl text-gold-light leading-none mb-1">18 Days</p>
              <p className="text-xs text-ivory/85 leading-snug">
                Average loom time invested in a single Double Ikkat silk saree.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-4">
            <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2">
              Our Craftsmanship
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight mb-5">
              Every Thread Carries the Rhythm of a Telangana Loom
            </h2>
            <p className="text-sm sm:text-[15px] text-charcoal-muted leading-relaxed mb-4">
              At <strong className="text-charcoal font-medium">Siri Handlooms</strong>, we work side-by-side with weaving families across Bhoodan Pochampally, Koyyalagudem, Narayanpet, and Armoor. Each saree and dress set begins as raw natural yarn — carefully tied, dip-dyed in rich skin-friendly pigments, and aligned thread by thread on traditional wooden pit looms.
            </p>
            <p className="text-sm sm:text-[15px] text-charcoal-muted leading-relaxed mb-7">
              By sourcing directly from master artisans without intermediary chains, we ensure dignified livelihoods for rural weavers while bringing certified, heirloom-quality weaves to your home at honest pricing.
            </p>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="border-l-2 border-gold pl-4">
                <p className="font-serif text-base text-maroon font-medium">Pure Natural Yarns</p>
                <p className="text-xs text-charcoal-muted mt-0.5">
                  Combed cotton, pure mulberry silk &amp; authentic Sico blends.
                </p>
              </div>
              <div className="border-l-2 border-gold pl-4">
                <p className="font-serif text-base text-maroon font-medium">Skin-Safe Dyes</p>
                <p className="text-xs text-charcoal-muted mt-0.5">
                  Colorfast, AZO-free dyes preserving vibrant heritage tones.
                </p>
              </div>
            </div>

            <Link to="/about" className="btn-outline">
              Read Our Weaver Story <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE US STRIP */}
      <section className="bg-maroon text-ivory border-y border-gold/40 woven-pattern-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {WHY_CHOOSE.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-sm bg-gold/15 border border-gold/50 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-gold-light" />
              </div>
              <div>
                <h3 className="font-serif text-base font-medium text-ivory mb-1">{title}</h3>
                <p className="text-xs text-ivory/75 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. CUSTOMER TESTIMONIALS SLIDER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2">
              Patron Love
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
              Cherished Across India
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevTestimonial}
              aria-label="Previous testimonials"
              className="w-10 h-10 rounded-full border border-ivory-deep bg-white text-charcoal hover:border-maroon hover:text-maroon flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextTestimonial}
              aria-label="Next testimonials"
              className="w-10 h-10 rounded-full border border-ivory-deep bg-white text-charcoal hover:border-maroon hover:text-maroon flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visibleTestimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white border border-ivory-deep rounded-sm p-6 sm:p-7 shadow-boutique flex flex-col justify-between transition-all duration-300 hover:border-gold/50"
            >
              <div>
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-gold text-gold" />
                  ))}
                </div>
                <p className="font-serif italic text-charcoal text-[15px] leading-relaxed mb-5">
                  “{t.quote}”
                </p>
              </div>
              <div className="pt-4 border-t border-ivory-warm">
                <p className="text-sm font-semibold text-maroon">{t.name}</p>
                <p className="text-xs text-charcoal-light">{t.location}</p>
                <p className="text-[11px] text-gold-dark mt-1 font-medium truncate">
                  Purchased: {t.product}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Dots */}
        <div className="flex justify-center gap-2 mt-7">
          {TESTIMONIALS.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTestimonialIdx(idx)}
              aria-label={`Show testimonial ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                testimonialIdx === idx ? 'w-7 bg-maroon' : 'w-2 bg-ivory-deep hover:bg-gold'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 7. INSTAGRAM / GALLERY GRID (4-COLUMN) */}
      <section className="bg-ivory-warm/60 border-t border-ivory-deep py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2 inline-flex items-center gap-1.5">
              <Instagram className="w-3.5 h-3.5" /> @sirihandlooms
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-charcoal mb-2">
              Styled Stories &amp; Loom Close-ups
            </h2>
            <p className="text-sm text-charcoal-muted">
              Daily dispatches from our looms, silk drapes, and customer celebrations.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {GALLERY_ITEMS.map((item) => (
              <Link
                key={item.id}
                to="/shop"
                className="group relative aspect-square rounded-sm overflow-hidden border border-ivory-deep bg-white"
              >
                <SafeImage
                  src={item.image}
                  alt={item.caption}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-[#1F1210]/0 group-hover:bg-[#1F1210]/65 transition-colors duration-300 flex flex-col items-center justify-center p-4 text-center opacity-0 group-hover:opacity-100">
                  <Instagram className="w-5 h-5 text-gold-light mb-2" />
                  <p className="text-xs text-ivory leading-snug line-clamp-3">
                    {item.caption}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
