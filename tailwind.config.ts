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
        // Tema Deep Ocean Teal, Soft Lagoon Aqua & Warm Senator Gold (selaras dengan lanskap Papua Barat Daya)
        navy: {
          DEFAULT: '#0F3D4C', // Biru Laut Dalam Utama (Deep Ocean Teal)
          dark: '#092630',    // Laut Dalam Gelap (Deep Abyssal Teal)
          light: '#175569',   // Ocean Teal Hover
          subtle: '#EAF4F6',  // Tint Aqua Laguna Lembut
        },
        gold: {
          DEFAULT: '#C49245', // Emas Hangat Senator & Cenderawasih
          light: '#FBF6EC',   // Krem Senja Lembut
          dark: '#8E6321',    // Emas Gelap (WCAG AA di atas putih)
        },
        surface: {
          DEFAULT: '#FFFFFF', // Putih Bersih
          muted: '#F5F9FA',   // Putih Laguna Sangat Halus
          soft: '#E9F1F3',    // Permukaan Aqua-Slate Lembut
          border: '#D9E5E8',  // Garis Pemisah Halus
        },
        ink: {
          DEFAULT: '#0E2229',   // Teks Utama Biru-Arang Gelap
          secondary: '#415A63', // Teks Sekunder
          muted: '#647D86',     // Teks Keterangan
        },
        status: {
          green: '#15803D',
          amber: '#B45309',
          red: '#B91C1C',
        },
      },
      fontFamily: {
        sans: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 61, 76, 0.04), 0 4px 16px -4px rgba(15, 61, 76, 0.08)',
        'card-hover':
          '0 4px 12px rgba(15, 61, 76, 0.08), 0 16px 32px -8px rgba(15, 61, 76, 0.14)',
        elevated:
          '0 2px 6px rgba(15, 61, 76, 0.06), 0 18px 40px -12px rgba(15, 61, 76, 0.16)',
      },
    },
  },
  plugins: [],
};

export default config;
