import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CsChatWidget } from '@/components/ui/CsChatWidget';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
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
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen flex flex-col bg-white text-ink">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <CsChatWidget />
      </body>
    </html>
  );
}
