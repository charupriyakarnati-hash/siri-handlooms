import React from 'react';

export default function LotusLogo({ className = 'w-9 h-9', darkBg = false }) {
  const strokeColor = darkBg ? '#D9BD82' : '#C5A059';
  const primaryColor = darkBg ? '#FAF8F5' : '#7A1C1C';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle woven diamond halo */}
      <circle cx="20" cy="20" r="18.2" stroke={strokeColor} strokeWidth="1" strokeDasharray="2.5 2" />
      <circle cx="20" cy="20" r="15.5" stroke={strokeColor} strokeWidth="0.7" opacity="0.65" />
      {/* Central lotus petal */}
      <path
        d="M20 9.5C17 14 16.5 18.6 18.5 22.4H21.5C23.5 18.6 23 14 20 9.5Z"
        fill={primaryColor}
      />
      {/* Left inner petal */}
      <path
        d="M18.2 22.2C14.8 20.6 12.6 17.6 12 13.8C15.1 14.3 17.6 16.8 18.2 22.2Z"
        fill={strokeColor}
      />
      {/* Right inner petal */}
      <path
        d="M21.8 22.2C25.2 20.6 27.4 17.6 28 13.8C24.9 14.3 22.4 16.8 21.8 22.2Z"
        fill={strokeColor}
      />
      {/* Outer delicate wings */}
      <path
        d="M16.5 23.2C13 22.8 10.6 20.8 9.2 18.4C11.9 18.5 14.5 20.1 16.5 23.2Z"
        fill={primaryColor}
        opacity="0.8"
      />
      <path
        d="M23.5 23.2C27 22.8 29.4 20.8 30.8 18.4C28.1 18.5 25.5 20.1 23.5 23.2Z"
        fill={primaryColor}
        opacity="0.8"
      />
      {/* Woven base cradle */}
      <path
        d="M12.5 25.5C14.8 27.3 17.3 28 20 28C22.7 28 25.2 27.3 27.5 25.5"
        stroke={strokeColor}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Tiny gold diamond accent */}
      <path d="M20 30L21.5 31.5L20 33L18.5 31.5L20 30Z" fill={strokeColor} />
    </svg>
  );
}
