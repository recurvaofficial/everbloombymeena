import { SITE_CONFIG } from '@/data/content';

export interface BouquetOrderPayload {
  bouquetName: string;
  priceAmount: string; // e.g. "2,200" or "Custom quote"
  cardMessage: string;
  deliveryDate: string; // yyyy-mm-dd
  city: string;
  customerName: string;
  isCustom?: boolean;
  customNotes?: string;
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MAX_URL_LENGTH = 1800;
const MAX_NOTE_TRIM = 280;

export function toLocalIsoDate(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDeliveryDateBounds(): { min: string; max: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxDate = new Date(today);
  maxDate.setFullYear(maxDate.getFullYear() + 1);
  return { min: toLocalIsoDate(today), max: toLocalIsoDate(maxDate) };
}

export function validateDeliveryDate(isoDate: string): string | null {
  const trimmed = isoDate.trim();
  if (!trimmed) {
    return 'Please pick a preferred delivery date.';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return 'Please choose a valid delivery date.';
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return 'Please choose a valid calendar date.';
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxDate = new Date(today);
  maxDate.setFullYear(maxDate.getFullYear() + 1);

  if (parsed < today) {
    return 'Delivery date cannot be in the past. Please choose today or a later date.';
  }
  if (parsed > maxDate) {
    return 'Please choose a delivery date within the next 12 months.';
  }
  return null;
}

export function formatDeliveryDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate.trim();
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return isoDate.trim();
  return `${day} ${MONTHS_SHORT[monthIdx]} ${year}`;
}

function cleanNote(raw: string, maxLen?: number): string {
  const stripped = raw
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim()
    .replace(/\.+$/, '')
    .trim();
  if (!stripped) return 'None';
  if (maxLen && stripped.length > maxLen) {
    return stripped.slice(0, maxLen).trim().replace(/\.+$/, '');
  }
  return stripped;
}

export function buildOrderEmailParts(
  order: BouquetOrderPayload,
  noteMaxLen?: number
): { subject: string; body: string } {
  const note = cleanNote(order.cardMessage, noteMaxLen);
  const formattedDate = order.deliveryDate.trim()
    ? formatDeliveryDate(order.deliveryDate)
    : 'Flexible';
  const city = order.city.trim().replace(/\.+$/, '') || 'Lahore';
  const name = order.customerName.trim().replace(/\.+$/, '') || 'Customer';

  if (order.isCustom) {
    const customDetails = cleanNote(order.customNotes || '', noteMaxLen);
    return {
      subject: 'Custom bouquet request',
      body: [
        'Hi Meena!',
        '',
        "I'd like to request a custom bouquet:",
        `Preferred flowers, wrap & colours: ${customDetails}`,
        `Card note: "${note}"`,
        `Delivery date: ${formattedDate}`,
        `City: ${city}`,
        `Name: ${name}`,
        '',
        'Thank you!',
        name,
      ].join('\n'),
    };
  }

  return {
    subject: `New order: ${order.bouquetName} (Rs. ${order.priceAmount})`,
    body: [
      'Hi Meena!',
      '',
      "I'd like to order:",
      `Bouquet: ${order.bouquetName}`,
      `Price: Rs. ${order.priceAmount}`,
      `Card note: "${note}"`,
      `Delivery date: ${formattedDate}`,
      `City: ${city}`,
      `Name: ${name}`,
      '',
      'Thank you!',
      name,
    ].join('\n'),
  };
}

export function buildOrderEmailLinks(order: BouquetOrderPayload): {
  subject: string;
  body: string;
  plainText: string;
  gmailUrl: string;
  mailtoUrl: string;
} {
  const to = SITE_CONFIG.brand.email;
  let parts = buildOrderEmailParts(order);

  const makeUrls = (p: { subject: string; body: string }) => {
    const su = encodeURIComponent(p.subject);
    const body = encodeURIComponent(p.body);
    return {
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${su}&body=${body}`,
      mailtoUrl: `mailto:${to}?subject=${su}&body=${body}`,
    };
  };

  let urls = makeUrls(parts);
  if (urls.gmailUrl.length > MAX_URL_LENGTH || urls.mailtoUrl.length > MAX_URL_LENGTH) {
    parts = buildOrderEmailParts(order, MAX_NOTE_TRIM);
    urls = makeUrls(parts);
  }

  return {
    subject: parts.subject,
    body: parts.body,
    plainText: `Subject: ${parts.subject}\n\n${parts.body}`,
    gmailUrl: urls.gmailUrl,
    mailtoUrl: urls.mailtoUrl,
  };
}

export function openOrderEmail(links: { gmailUrl: string; mailtoUrl: string }): void {
  if (typeof window === 'undefined') return;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if (isCoarse) {
    window.location.href = links.mailtoUrl;
    return;
  }
  window.open(links.gmailUrl, '_blank', 'noopener,noreferrer');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
