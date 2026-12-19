import type { Metadata, Viewport } from 'next';
import { Fraunces, Caveat, Plus_Jakarta_Sans } from 'next/font/google';
import { SITE_CONFIG } from '@/data/content';
import './globals.css';

// Brand wordmark fonts ONLY (.brand-wordmark / .brand-wordmark-sig)
const fraunces = Fraunces({
  subsets: ['latin'],
  axes: ['SOFT'],
  style: ['normal'],
  variable: '--font-wordmark',
  display: 'swap',
  preload: false,
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-wordmark-sig',
  display: 'swap',
  preload: false,
});

// Single site font: Plus Jakarta Sans (variable 300-800)
const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-sans-main',
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: 'Everbloom by Meena',
  description: SITE_CONFIG.brand.description,
  keywords: [
    'Everbloom by Meena',
    'chenille bouquet',
    'pipe cleaner flowers',
    'handmade bouquets Lahore',
    'handmade bouquets Pakistan',
    'eternal flowers',
    'custom gift bouquet',
  ],
  openGraph: {
    title: 'Everbloom by Meena',
    description: SITE_CONFIG.brand.description,
    type: 'website',
    locale: 'en_PK',
  },
};

export const viewport: Viewport = {
  themeColor: SITE_CONFIG.colors.bgLavender,
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${caveat.variable} ${plusJakartaSans.variable}`}
    >
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
      </head>
      <body className="antialiased selection:bg-[#9A7BC8]/30 selection:text-[#2A1140]">
        {children}
      </body>
    </html>
  );
}
