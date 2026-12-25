import React, { useState, useEffect } from 'react';
import LotusLogo from './LotusLogo';

/**
 * Renders images cleanly with a subtle woven handloom fallback if an asset is still loading or missing.
 */
export default function SafeImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  label = 'Siri Handlooms',
  loading = 'lazy',
  onError,
}) {
  const [errored, setErrored] = useState(!src);

  useEffect(() => {
    setErrored(!src);
  }, [src]);

  const handleError = (e) => {
    setErrored(true);
    onError?.(e);
  };

  if (errored || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-ivory-warm via-gold-soft to-maroon-soft text-center p-4 woven-pattern-bg ${className}`}
      >
        <LotusLogo className="w-10 h-10 mb-2 opacity-80" />
        <p className="font-serif text-xs text-maroon tracking-wide">{label}</p>
        <p className="text-[10px] text-charcoal-light mt-0.5 line-clamp-1">{alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={handleError}
      className={containerClassName ? `${className} ${containerClassName}` : className}
    />
  );
}
