import React from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useStore();

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 rounded-sm border border-gold/40 bg-charcoal px-4 py-3 text-ivory shadow-boutique-hover animate-fade-in-up"
        >
          {toast.type === 'info' ? (
            <Info className="w-4 h-4 text-gold shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-gold shrink-0" />
          )}
          <span className="text-xs sm:text-sm leading-snug flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-ivory/60 hover:text-ivory transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
