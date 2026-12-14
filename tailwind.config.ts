import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Deep Ocean Teal & Senator Gold (Papua Barat Daya parliamentary identity)
        navy: {
          DEFAULT: '#0F3D4C', // 11.72:1 on white
          dark: '#092630',    // 15.77:1 white-on-dark
          light: '#175569',   // hover surface
          subtle: '#EAF4F6',  // 10.47:1 navy-on-subtle
        },
        gold: {
          DEFAULT: '#C49245', // Decorative accent & dark-ink chip fill (5.67:1 with navy-dark)
          warm: '#E6CAA8',    // 10.05:1 with navy-dark
          light: '#FBF6EC',   // Soft warm highlight surface
          dark: '#8E6321',    // 5.31:1 on white (WCAG AA normal text)
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F5F8F9',
          soft: '#E8F0F2',
          border: '#D4E1E5',
        },
        ink: {
          DEFAULT: '#0E2229',   // 16.41:1 on white
          secondary: '#415A63', // 7.32:1 on white
          muted: '#526B74',     // 5.65:1 on white (WCAG AA compliant)
        },
        status: {
          green: '#15803D',
          amber: '#B45309',
          red: '#B91C1C',
        },
      },
      fontFamily: {
        sans: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-newsreader)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(9, 38, 48, 0.05)',
        'card-hover': '0 6px 20px -6px rgba(9, 38, 48, 0.14)',
        elevated: '0 14px 36px -12px rgba(9, 38, 48, 0.22)',
      },
    },
  },
  plugins: [],
};

export default config;
