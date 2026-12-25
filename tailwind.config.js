/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: '#FAF8F5',
          warm: '#F3EEE6',
          deep: '#EAE2D6',
        },
        maroon: {
          DEFAULT: '#7A1C1C',
          dark: '#5C1313',
          light: '#962B2B',
          soft: '#F7EFEF',
        },
        gold: {
          DEFAULT: '#C5A059',
          light: '#D9BD82',
          dark: '#A37E38',
          soft: '#FAF4E8',
        },
        charcoal: {
          DEFAULT: '#2B2B2B',
          muted: '#5C5550',
          light: '#8A817A',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Lora', 'Georgia', 'serif'],
        sans: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        boutique: '0 8px 30px rgba(43, 43, 43, 0.06)',
        'boutique-hover': '0 16px 40px rgba(122, 28, 28, 0.12)',
        gold: '0 4px 20px rgba(197, 160, 89, 0.25)',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.5s ease-out forwards',
        'slide-in-right': 'slideInRight 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fade-in': 'fadeIn 0.25s ease-out forwards',
        'scale-in': 'scaleIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
};
