import React from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { POLICIES } from '../data/policies';

export default function PolicyModal() {
  const { activePolicy, setActivePolicy } = useStore();
  if (!activePolicy || !POLICIES[activePolicy]) return null;

  const policy = POLICIES[activePolicy];

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-xs animate-fade-in"
      onClick={() => setActivePolicy(null)}
    >
      <div
        className="bg-ivory border border-gold/40 rounded-sm max-w-2xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-ivory-deep bg-white">
          <div>
            <h2 className="font-serif text-xl text-maroon">{policy.title}</h2>
            <p className="text-[11px] text-charcoal-light">Last updated: {policy.updated}</p>
          </div>
          <button
            type="button"
            onClick={() => setActivePolicy(null)}
            className="p-2 rounded-full text-charcoal-muted hover:text-maroon hover:bg-ivory-warm transition-colors"
            aria-label="Close policy modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {policy.sections.map((section) => (
            <div key={section.heading}>
              <h3 className="font-serif text-base text-charcoal font-medium mb-1.5">
                {section.heading}
              </h3>
              <p className="text-sm text-charcoal-muted leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-ivory-deep bg-white flex justify-end">
          <button
            type="button"
            onClick={() => setActivePolicy(null)}
            className="btn-primary py-2 px-5 text-xs"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
}
