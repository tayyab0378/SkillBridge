
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary brand colors
        forest: {
          DEFAULT: '#14213D',
          hover: '#2563EB',
          deep: '#0F172A',
        },

        // Background
        ivory: '#F8FAFC',

        // Teal accents
        sage: {
          light: '#CCFBF1',
          DEFAULT: '#E6FFFB',
        },

        mint: '#14B8A6',

        // Typography
        charcoal: {
          DEFAULT: '#1E293B',
          soft: '#475569',
          muted: '#64748B',
        },

        // Borders
        line: {
          DEFAULT: '#E2E8F0',
          strong: '#CBD5E1',
        },

        // Additional brand colors
        royal: {
          DEFAULT: '#2563EB',
          light: '#DBEAFE',
          deep: '#1D4ED8',
        },

        teal: {
          DEFAULT: '#14B8A6',
          light: '#CCFBF1',
          deep: '#0F766E',
        },

        amber: {
          DEFAULT: '#F59E0B',
          light: '#FEF3C7',
        },

        // Status colors
        success: '#16A34A',
        warning: '#F59E0B',
        error: '#DC2626',
      },

      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },

      boxShadow: {
        card: '0 1px 2px rgba(20, 33, 61, 0.04), 0 4px 16px rgba(20, 33, 61, 0.06)',
        cardHover: '0 2px 4px rgba(20, 33, 61, 0.06), 0 12px 32px rgba(20, 33, 61, 0.10)',
      },
    },
  },
  plugins: [],
};
