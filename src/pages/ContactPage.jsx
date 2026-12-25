import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../data/products';

const STORE_PHONE_DISPLAY = '+91 95817 47958';
const STORE_PHONE_TEL = '+919581747958';
const STORE_WHATSAPP_NUMBER = '919581747958';
const STORE_EMAIL = 'your-email@example.com';

export default function ContactPage() {
  const { showToast } = useStore();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = 'Please enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) err.email = 'Enter a valid email';
    if (form.message.trim().length < 10) err.message = 'Please share a brief message (min 10 characters)';
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setSubmitted(true);
    showToast('Thank you! Our team will respond within 24 hours.');
    setForm({ name: '', email: '', phone: '', subject: '', message: '' });
  };

  const whatsappLink = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    'Namaste Siri Handlooms! I have a question regarding your collection.'
  )}`;

  return (
    <div className="bg-ivory min-h-screen">
      <section className="bg-ivory-warm border-b border-ivory-deep woven-pattern-bg py-14 text-center px-4">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-semibold mb-2">
          We’d Love To Hear From You
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] text-charcoal mb-2">
          Contact Siri Handlooms
        </h1>
        <p className="text-sm text-charcoal-muted max-w-xl mx-auto">
          Questions about bulk wedding gifting, custom blouse matching, or loom availability? Reach out directly to our Telangana studio.
        </p>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Info Cards */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-ivory-deep rounded-sm p-6 shadow-boutique space-y-5">
            <h2 className="font-serif text-xl text-maroon border-b border-ivory-deep pb-3">
              Studio &amp; Support Details
            </h2>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-sm bg-gold-soft flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-maroon" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-charcoal-light">
                  Handloom Studio Address
                </p>
                <p className="text-sm text-charcoal mt-0.5 leading-relaxed">
                  Plot No. 42, Weaver’s Co-op Enclave,<br />
                  Bhoodan Pochampally, Yadadri Bhuvanagiri,<br />
                  Telangana — 508284, India
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-sm bg-gold-soft flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5 text-maroon" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-charcoal-light">
                  Phone &amp; WhatsApp
                </p>
                <a href={`tel:${STORE_PHONE_TEL}`} className="text-sm text-maroon font-medium hover:underline block mt-0.5">
                  {STORE_PHONE_DISPLAY}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-sm bg-gold-soft flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-maroon" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-charcoal-light">
                  Email Inquiries
                </p>
                <a href={`mailto:${STORE_EMAIL}`} className="text-sm text-maroon font-medium hover:underline block mt-0.5">
                  {STORE_EMAIL}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-sm bg-gold-soft flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-maroon" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-charcoal-light">
                  Store Hours
                </p>
                <p className="text-sm text-charcoal mt-0.5">
                  Monday – Saturday: 10:00 AM – 7:00 PM IST
                </p>
                <p className="text-xs text-charcoal-light">Sunday: Closed (WhatsApp replies next morning)</p>
              </div>
            </div>
          </div>

          <a
            href={whatsappLink || buildWhatsAppUrl('Namaste Siri Handlooms! I have a question regarding your collection.')}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 px-5 rounded-sm bg-[#25D366] hover:bg-[#1FB858] text-white font-medium text-sm flex items-center justify-center gap-2.5 shadow-boutique transition-colors"
          >
            <MessageCircle className="w-5 h-5" /> Instant Chat on WhatsApp
          </a>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white border border-ivory-deep rounded-sm p-6 sm:p-8 shadow-boutique">
          <h2 className="font-serif text-2xl text-charcoal mb-2">Send Us a Message</h2>
          <p className="text-xs sm:text-sm text-charcoal-muted mb-6">
            Looking for a specific colour drape or video shopping slot? Write to us and our curator will assist personally.
          </p>

          {submitted && (
            <div className="mb-6 p-4 rounded-sm bg-green-50 border border-green-200 flex items-start gap-3 text-sm text-green-800">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Message received!</p>
                <p className="text-xs mt-0.5">
                  Our Siri Handlooms curator will get back to you within 24 business hours.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Full Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  className={`input-boutique ${errors.name ? 'border-maroon' : ''}`}
                />
                {errors.name && <p className="text-[11px] text-maroon mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Email Address *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className={`input-boutique ${errors.email ? 'border-maroon' : ''}`}
                />
                {errors.email && <p className="text-[11px] text-maroon mt-1">{errors.email}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Phone / WhatsApp</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder={STORE_PHONE_DISPLAY}
                  className="input-boutique"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Topic</label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="input-boutique bg-white"
                >
                  <option value="">General Inquiry</option>
                  <option value="order">Order Support</option>
                  <option value="wedding">Bridal / Bulk Wedding Gifting</option>
                  <option value="video">Video Shopping Appointment</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-charcoal mb-1">Message *</label>
              <textarea
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us about the weave, colour, or occasion you are shopping for..."
                className={`input-boutique ${errors.message ? 'border-maroon' : ''}`}
              />
              {errors.message && <p className="text-[11px] text-maroon mt-1">{errors.message}</p>}
            </div>

            <button type="submit" className="btn-primary px-8">
              <Send className="w-4 h-4" /> Send Message
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
