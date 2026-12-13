import { SITE_CONFIG } from '@/data/content';

export interface BouquetOrderPayload {
  bouquetName: string;
  bouquetNumber?: string;
  priceDisplay: string;
  cardMessage: string;
  deliveryDate: string;
  city: string;
  customerName: string;
  customerPhone: string;
  isCustom?: boolean;
  customNotes?: string;
}

/**
 * Builds a pre-filled WhatsApp deep link so the order lands directly in
 * Everbloom by Meena's WhatsApp chat with all customer & bouquet details.
 */
export function buildWhatsAppLink(order?: Partial<BouquetOrderPayload>): string {
  const base = `https://wa.me/${SITE_CONFIG.brand.whatsappNumber}`;
  if (!order || !order.bouquetName) {
    const greeting = `Hi Meena! I'd love to ask about ordering an Everbloom chenille bouquet.`;
    return `${base}?text=${encodeURIComponent(greeting)}`;
  }

  const lines: string[] = [
    `Hi Meena! I'd like to order from Everbloom:`,
    ``,
    `Bouquet: ${order.bouquetNumber ? `${order.bouquetNumber} — ` : ''}${order.bouquetName}`,
    `Price: ${order.priceDisplay || 'Custom quote'}`,
  ];

  if (order.isCustom && order.customNotes?.trim()) {
    lines.push(`Custom colours / flowers: ${order.customNotes.trim()}`);
  }

  if (order.cardMessage?.trim()) {
    lines.push(`Gift card message: "${order.cardMessage.trim()}"`);
  }

  if (order.deliveryDate?.trim()) {
    lines.push(`Preferred delivery date: ${order.deliveryDate.trim()}`);
  }

  if (order.city?.trim()) {
    lines.push(`City: ${order.city.trim()}`);
  }

  if (order.customerName?.trim()) {
    lines.push(`Name: ${order.customerName.trim()}`);
  }

  if (order.customerPhone?.trim()) {
    lines.push(`Phone: ${order.customerPhone.trim()}`);
  }

  lines.push(``, `Sent via everbloombymeena`);

  return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
}
