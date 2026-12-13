export interface BouquetChapter {
  id: string;
  index: number;
  number: string; // "01" .. "07"
  chapterTitle: string; // e.g., "The Confession"
  slug: string;
  headlineLine1: string; // Serif caps, e.g., "SAY IT LOUD,"
  headlineLine2: string; // Script/handwritten accent, e.g., "in red."
  flowers: string[]; // Dominant stems for spec list
  wrapAndRibbon: string;
  madeFor: string;
  cardReads: string;
  price: number;
  priceDisplay: string; // "Rs. 2,200"
  ghostWord: string;
  bouquetScale: number; // Normalized per-slide scale based on measured visible bounds & optical fill
  palette: {
    mode: 'dark' | 'light';
    bgFrom: string;
    bgTo: string;
    radialGlow: string;
    text: string;
    textMuted: string;
    accent: string; // Bouquet-specific accent
    purpleInk: string; // Accessible purple for eyebrow/price on this bg
    particleColors: string[]; // For ambient petals & shatter swirl
  };
}

export const SITE_CONFIG = {
  brand: {
    name: 'Everbloom',
    signature: 'by Meena',
    tagline: 'Fuzzy feelings, handmade.',
    est: 'EST. 2026',
    description:
      'Handmade chenille pipe-cleaner bouquets crafted stem by stem by Meena. Flowers that never wilt, wrapped with love and delivered across Pakistan.',
    instagramHandle: '@everbloombymeena',
    instagramUrl: 'https://instagram.com/everbloombymeena',
    email: 'everbloombymeena@gmail.com',
    whatsappNumber: '923214258890',
    whatsappDisplay: '+92 321 4258890',
  },
  colors: {
    // Eyedropper-verified from the Everbloom logo & stamp artwork
    bgLavender: '#E7D7F1',
    purpleDeep: '#5B2A86',
    purpleRoyal: '#6C059E',
    purpleCard: '#55298A',
    purpleMid: '#9A7BC8',
    purpleSoft: '#D5B8E4',
    purpleDark: '#3D1766',
    ink: '#2A1140',
  },
  nav: [
    { label: 'Bouquets', href: '#chapter-01' },
    { label: 'Atelier', href: '#atelier' },
    { label: 'Custom order', action: 'custom-order' as const },
    { label: 'Delivery', href: '#finale' },
    { label: 'Chat on WhatsApp', action: 'whatsapp' as const },
  ],
  loader: {
    monoTagline: 'FUZZY FEELINGS, HANDMADE · EST. 2026',
    hint: 'Scroll or tap to open',
  },
  atelier: {
    eyebrow: 'THE ATELIER',
    headlineLine1: 'TWISTED BY HAND,',
    headlineLine2: 'never wilting.',
    body: 'Every Everbloom bouquet begins as soft chenille stems—twisted petal by petal, shaped with warm wire, finished with satin ribbon and a handwritten card. Made to stay fuzzy forever.',
    highlights: [
      { label: 'CRAFT', value: '100% hand-twisted chenille stems' },
      { label: 'LIFESPAN', value: 'Keeps its bloom for years' },
      { label: 'FINISHING', value: 'Satin ribbon + handwritten gift card' },
    ],
  },
  finale: {
    eyebrow: 'ALL SEVEN BOUQUETS',
    headlineLine1: 'SEVEN WAYS TO',
    headlineLine2: 'say it forever.',
    subline: 'WHAT WILL',
    sublineScript: 'you say?',
    body: 'Hand-twisted in Meena’s atelier, wrapped in satin, and sent with your exact words on the card.',
    ctaLabel: 'ORDER A BOUQUET',
    customCtaLabel: 'REQUEST CUSTOM BOUQUET',
  },
  deliveryCities: [
    'Lahore',
    'Karachi',
    'Islamabad',
    'Rawalpindi',
    'Faisalabad',
    'Multan',
    'Other city in Pakistan',
  ],
} as const;

export const BOUQUETS: BouquetChapter[] = [
  {
    id: 'bouquet-01',
    index: 0,
    number: '01',
    chapterTitle: 'The Scarlet Lily',
    slug: 'the-scarlet-lily',
    headlineLine1: 'SAY IT LOUD,',
    headlineLine2: 'in red.',
    flowers: [
      'Red lily + gold stamens',
      'Red pearl blossoms',
      'Olive leaves + curly tendrils',
    ],
    wrapAndRibbon: 'Smoky grey-black wrap · burgundy-red satin ribbon',
    madeFor: 'First crushes, last chances',
    cardReads: '"I meant every word, fuzzy and all."',
    price: 2200,
    priceDisplay: 'Rs. 2,200',
    ghostWord: 'Lily',
    bouquetScale: 0.96,
    palette: {
      mode: 'dark',
      bgFrom: '#14302D',
      bgTo: '#0B1B1A',
      radialGlow: 'rgba(201, 119, 107, 0.24)',
      text: '#F6F0EC',
      textMuted: 'rgba(246, 240, 236, 0.72)',
      accent: '#C9776B',
      purpleInk: '#D8BAFA',
      particleColors: ['#9E1B32', '#C93B4B', '#C9776B', '#546A3B', '#E3B448'],
    },
  },
  {
    id: 'bouquet-02',
    index: 1,
    number: '02',
    chapterTitle: 'The Blush Lily',
    slug: 'the-blush-lily',
    headlineLine1: 'SOFTER THAN',
    headlineLine2: 'sorry.',
    flowers: [
      'Pink lily + cream pearl blossoms',
      'White blossoms',
      'Olive leaves',
    ],
    wrapAndRibbon: 'Frosted white wrap · pink satin ribbon',
    madeFor: 'Mended plans, mended hearts',
    cardReads: '"Let me make it up to you."',
    price: 1800,
    priceDisplay: 'Rs. 1,800',
    ghostWord: 'Lily',
    bouquetScale: 1.0,
    palette: {
      mode: 'light',
      bgFrom: '#F5EAE4',
      bgTo: '#F1E2DC',
      radialGlow: 'rgba(183, 110, 121, 0.22)',
      text: '#3A2A2C',
      textMuted: 'rgba(58, 42, 44, 0.72)',
      accent: '#B76E79',
      purpleInk: '#5B2A86',
      particleColors: ['#F2A7B5', '#F7D7DC', '#B76E79', '#FFF8F3', '#607346'],
    },
  },
  {
    id: 'bouquet-03',
    index: 2,
    number: '03',
    chapterTitle: 'The Golden Sunflower',
    slug: 'the-golden-sunflower',
    headlineLine1: 'GRATITUDE IN',
    headlineLine2: 'full bloom.',
    flowers: [
      'Sunflower + pink tulip',
      'Mint blossom + lavender spike',
      'Curly tendrils',
    ],
    wrapAndRibbon: 'Frosted/grey wrap · purple satin ribbon',
    madeFor: 'Favours, rescues, ordinary Tuesdays',
    cardReads: '"You didn’t have to. You did."',
    price: 2000,
    priceDisplay: 'Rs. 2,000',
    ghostWord: 'Sunflower',
    bouquetScale: 0.94,
    palette: {
      mode: 'light',
      bgFrom: '#FAF3E4',
      bgTo: '#F5ECD7',
      radialGlow: 'rgba(217, 138, 31, 0.22)',
      text: '#322618',
      textMuted: 'rgba(50, 38, 24, 0.72)',
      accent: '#D98A1F',
      purpleInk: '#5B2A86',
      particleColors: ['#F4C430', '#D98A1F', '#F28AA8', '#B191DC', '#9DE2CA'],
    },
  },
  {
    id: 'bouquet-04',
    index: 3,
    number: '04',
    chapterTitle: 'The Sky Lily',
    slug: 'the-sky-lily',
    headlineLine1: 'SLEEP WELL,',
    headlineLine2: 'my dear.',
    flowers: [
      'Sky-blue lily, frilled white edge',
      'Yellow stamens',
      'White/grey lavender spike',
    ],
    wrapAndRibbon: 'Teal wrap · white satin ribbon',
    madeFor: 'Long distances, late-night calls',
    cardReads: '"Same moon. Not far."',
    price: 1900,
    priceDisplay: 'Rs. 1,900',
    ghostWord: 'Lily',
    bouquetScale: 0.91,
    palette: {
      mode: 'dark',
      bgFrom: '#132B45',
      bgTo: '#0E1F33',
      radialGlow: 'rgba(156, 201, 228, 0.22)',
      text: '#EDF4FA',
      textMuted: 'rgba(237, 244, 250, 0.72)',
      accent: '#9CC9E4',
      purpleInk: '#D8BAFA',
      particleColors: ['#78B9E6', '#9CC9E4', '#F3F8FC', '#EBD04E', '#679EB0'],
    },
  },
  {
    id: 'bouquet-05',
    index: 4,
    number: '05',
    chapterTitle: 'The Azure Calla',
    slug: 'the-azure-calla',
    headlineLine1: "TO ALL YOU'VE",
    headlineLine2: 'become.',
    flowers: [
      'Blue lily + white calla w/ yellow spadix',
      'White daisies + blue bud',
      'Twisted blue spike',
    ],
    wrapAndRibbon: 'White organza · satin ribbon',
    madeFor: 'Graduations, new jobs, new names',
    cardReads: '"Look at you."',
    price: 2200,
    priceDisplay: 'Rs. 2,200',
    ghostWord: 'Calla',
    bouquetScale: 0.92,
    palette: {
      mode: 'light',
      bgFrom: '#EFF5F8',
      bgTo: '#E6EEF2',
      radialGlow: 'rgba(62, 143, 201, 0.20)',
      text: '#12263A',
      textMuted: 'rgba(18, 38, 58, 0.72)',
      accent: '#3E8FC9',
      purpleInk: '#5B2A86',
      particleColors: ['#4AA3DF', '#3E8FC9', '#FFFFFF', '#F3C73B', '#8BC6EC'],
    },
  },
  {
    id: 'bouquet-06',
    index: 5,
    number: '06',
    chapterTitle: 'The Garden Bloom',
    slug: 'the-garden-bloom',
    headlineLine1: 'ANOTHER YEAR,',
    headlineLine2: 'more you.',
    flowers: [
      'Sunflower + blue hydrangea w/ pearls',
      'Pink lily + lavender/pink spikes',
      'White blossoms',
    ],
    wrapAndRibbon: 'Glossy pink wrap · pale pink ribbon',
    madeFor: 'Birthdays, half-birthdays, just because',
    cardReads: '"Make a wish. Then another."',
    price: 2500,
    priceDisplay: 'Rs. 2,500',
    ghostWord: 'Sunflower',
    bouquetScale: 0.95,
    palette: {
      mode: 'light',
      bgFrom: '#F5DBE8',
      bgTo: '#F0CFDF',
      radialGlow: 'rgba(184, 58, 107, 0.20)',
      text: '#3B1829',
      textMuted: 'rgba(59, 24, 41, 0.72)',
      accent: '#B83A6B',
      purpleInk: '#5B2A86',
      particleColors: ['#F298B8', '#68B4EA', '#F4C63D', '#B83A6B', '#D0A5E6'],
    },
  },
  {
    id: 'bouquet-07',
    index: 6,
    number: '07',
    chapterTitle: 'The Monochrome Lily',
    slug: 'the-monochrome-lily',
    headlineLine1: 'BEAUTIFUL IN',
    headlineLine2: 'black & white.',
    flowers: [
      'Grey/white lily w/ black-edged petals',
      'Grey gerbera + black tulip bud',
      'Black/white blooms',
    ],
    wrapAndRibbon: 'Smoky black wrap · black satin ribbon',
    madeFor: 'Bold taste, quiet gestures',
    cardReads: '"Never goes out of style."',
    price: 2300,
    priceDisplay: 'Rs. 2,300',
    ghostWord: 'Lily',
    bouquetScale: 0.89,
    palette: {
      mode: 'dark',
      bgFrom: '#1E2025',
      bgTo: '#16171A',
      radialGlow: 'rgba(201, 204, 214, 0.16)',
      text: '#F2F3F7',
      textMuted: 'rgba(242, 243, 247, 0.72)',
      accent: '#C9CCD6',
      purpleInk: '#D8BAFA',
      particleColors: ['#E6E8EE', '#9CA1AF', '#262930', '#C9CCD6', '#FFFFFF'],
    },
  },
];
