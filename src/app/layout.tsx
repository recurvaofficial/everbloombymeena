import type { Metadata, Viewport } from 'next';
import { Fraunces, Caveat, JetBrains_Mono, Inter } from 'next/font/google';
import { SITE_CONFIG } from '@/data/content';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-script',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${SITE_CONFIG.brand.name} ${SITE_CONFIG.brand.signature} — ${SITE_CONFIG.brand.tagline}`,
  description: SITE_CONFIG.brand.description,
  keywords: [
    'Everbloom by Meena',
    'chenille bouquet',
    'pipe cleaner flowers',
    'handmade bouquets Pakistan',
    'eternal flowers',
    'custom gift bouquet',
  ],
  openGraph: {
    title: `${SITE_CONFIG.brand.name} ${SITE_CONFIG.brand.signature}`,
    description: SITE_CONFIG.brand.description,
    type: 'website',
    locale: 'en_PK',
  },
  icons: {
    icon: '/brand/favicon-bouquet.png',
    apple: '/brand/favicon-bouquet.png',
  },
};

export const viewport: Viewport = {
  themeColor: SITE_CONFIG.colors.bgLavender,
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${caveat.variable} ${jetbrainsMono.variable} ${inter.variable}`}
    >
      <body className="antialiased selection:bg-[#9A7BC8]/30 selection:text-[#2A1140]">
        {children}
      </body>
    </html>
  );
}
