import type { Metadata } from 'next';
import { Newsreader, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CsChatWidget } from '@/components/ui/CsChatWidget';
import { MotionProvider } from '@/components/motion/MotionPrimitives';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Portal Resmi DPD RI Provinsi Papua Barat Daya',
    template: '%s | DPD RI Papua Barat Daya',
  },
  description:
    'Portal informasi kelembagaan resmi Kantor Perwakilan Dewan Perwakilan Daerah Republik Indonesia Provinsi Papua Barat Daya.',
  icons: {
    icon: '/images/logo-dpd.png',
    shortcut: '/images/logo-dpd.png',
    apple: '/images/logo-dpd.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${newsreader.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-ink">
        <MotionProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-navy focus:text-white focus:text-sm focus:font-semibold focus:shadow-elevated"
          >
            Lewati ke konten utama
          </a>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <CsChatWidget />
        </MotionProvider>
      </body>
    </html>
  );
}
