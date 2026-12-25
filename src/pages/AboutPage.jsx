import React from 'react';
import { Link } from 'react-router-dom';
import { Award, HandHeart, Leaf, Sparkles, ArrowRight } from 'lucide-react';
import SafeImage from '../components/SafeImage';

export default function AboutPage() {
  return (
    <div className="bg-ivory min-h-screen">
      {/* Header */}
      <section className="bg-maroon text-ivory py-16 sm:py-24 woven-pattern-bg border-b-2 border-gold/50">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-light font-medium mb-3">
            Our Heritage &amp; Purpose
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-tight mb-5">
            Woven by Hands, Rooted in Telangana
          </h1>
          <p className="text-sm sm:text-base text-ivory/85 leading-relaxed max-w-2xl mx-auto font-light">
            Siri Handlooms began with a simple promise: keep the rhythmic clatter of wooden pit looms thriving by connecting master weavers of Telangana directly with patrons who value honest, heirloom craft.
          </p>
        </div>
      </section>

      {/* Split Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="aspect-[4/3] rounded-sm overflow-hidden shadow-boutique-hover border border-gold/30">
          <SafeImage
            src="/images/craft-loom.jpg"
            alt="Artisan weaving silk threads on a Telangana wooden loom"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-5">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold">
            The Loom-to-Wardrobe Promise
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight">
            Honouring Generations of Ikkat &amp; Cotton Artistry
          </h2>
          <p className="text-sm sm:text-[15px] text-charcoal-muted leading-relaxed">
            In the sunlit lanes of Bhoodan Pochampally, Koyyalagudem, Narayanpet, and Armoor, every motif is first calculated mathematically on graph paper, tied with cotton twine across thousands of silk threads, dip-dyed in small batches, and finally interlaced by hand with hypnotic accuracy.
          </p>
          <p className="text-sm sm:text-[15px] text-charcoal-muted leading-relaxed">
            Unlike mass power-loom imitations, genuine handloom breathes with your skin, ages gracefully, and carries the unmistakable human touch of its maker. When you drape a Siri Handlooms saree or dress your home in our ikkat cotton linen, you directly sustain over 120 artisan households.
          </p>
          <div className="pt-2">
            <Link to="/shop" className="btn-primary">
              Explore Our Weaves <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Values Grid */}
      <section className="bg-ivory-warm border-y border-ivory-deep py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: HandHeart,
              title: 'Fair Direct Wages',
              desc: 'We buy directly from weaving cooperatives and pay promptly on loom completion.',
            },
            {
              icon: Leaf,
              title: 'Pure Natural Fibers',
              desc: 'Mulberry silk, combed long-staple cotton, and authentic Telangana Sico blends.',
            },
            {
              icon: Award,
              title: 'Handloom Authenticity',
              desc: 'Every single saree undergoes manual weave verification prior to dispatch.',
            },
            {
              icon: Sparkles,
              title: 'Modern Boutique Taste',
              desc: 'Heritage palettes thoughtfully edited for contemporary Indian wardrobes and homes.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique">
              <div className="w-11 h-11 rounded-sm bg-gold-soft border border-gold/30 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-maroon" />
              </div>
              <h3 className="font-serif text-lg text-charcoal mb-1.5">{title}</h3>
              <p className="text-xs sm:text-sm text-charcoal-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
