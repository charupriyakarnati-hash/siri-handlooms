import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/products';

export default function WhatsAppButton() {
  return (
    <a
      href={buildWhatsAppUrl(
        'Namaste Siri Handlooms! I would like help choosing a saree or handloom piece.'
      )}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Siri Handlooms on WhatsApp"
      className="fixed bottom-5 right-5 z-[80] group flex items-center gap-2.5 rounded-full bg-[#25D366] text-white px-4 py-3 shadow-lg hover:bg-[#1FB858] hover:shadow-xl transition-all duration-300"
    >
      <MessageCircle className="w-5 h-5 fill-white/15 shrink-0" />
      <span className="hidden sm:inline text-xs font-semibold tracking-wide pr-0.5">
        Chat on WhatsApp
      </span>
    </a>
  );
}
