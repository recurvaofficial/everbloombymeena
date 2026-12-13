'use client';

import React, { useEffect, useState } from 'react';
import { BOUQUETS, SITE_CONFIG } from '@/data/content';
import { buildWhatsAppLink } from '@/lib/order';
import { type OrderTarget, useSceneStore } from '@/store/useSceneStore';
import { BouquetPicture } from './BouquetPicture';

function OrderDrawerContent({
  orderTarget,
}: {
  orderTarget: Exclude<OrderTarget, null>;
}) {
  const closeOrderDrawer = useSceneStore((s) => s.closeOrderDrawer);
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);

  const isCustom = orderTarget.kind === 'custom';
  const selectedBouquet =
    orderTarget.kind === 'bouquet'
      ? BOUQUETS.find((b) => b.id === orderTarget.bouquetId) || BOUQUETS[0]
      : null;

  const [cardMessage, setCardMessage] = useState(
    selectedBouquet ? selectedBouquet.cardReads.replace(/^"|"$/g, '') : ''
  );
  const [deliveryDate, setDeliveryDate] = useState('');
  const [city, setCity] = useState<string>(SITE_CONFIG.deliveryCities[0]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOrderDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeOrderDrawer]);

  const previewUrl = buildWhatsAppLink({
    bouquetName: isCustom ? 'Custom Chenille Bouquet' : selectedBouquet?.chapterTitle,
    bouquetNumber: selectedBouquet?.number,
    priceDisplay: isCustom ? 'Custom quote (from Rs. 1,800)' : selectedBouquet?.priceDisplay,
    cardMessage,
    deliveryDate,
    city,
    customerName,
    customerPhone,
    isCustom,
    customNotes,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedUrl(previewUrl);
    window.open(previewUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1A0A28]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeOrderDrawer();
      }}
    >
      <div className="relative flex h-full w-full max-w-md flex-col overflow-y-auto rounded-none sm:rounded-l-2xl bg-[#E7D7F1] text-[#2A1140] shadow-xl border-l border-[#5B2A86]/15 pb-[env(safe-area-inset-bottom)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#5B2A86]/15 bg-[#E7D7F1]/95 px-6 py-4 backdrop-blur-sm">
          <div>
            <p className="font-mono-label text-[10px] text-[#5B2A86]">
              {isCustom ? 'BESPOKE ATELIER ORDER' : `CHAPTER ${selectedBouquet?.number} · WHATSAPP ORDER`}
            </p>
            <h2 id="order-drawer-title" className="font-display text-2xl text-[#2A1140]">
              {isCustom ? 'Custom Bouquet' : selectedBouquet?.chapterTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeOrderDrawer}
            aria-label="Close order drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#5B2A86]/25 text-[#5B2A86] transition hover:bg-[#5B2A86] hover:text-[#E7D7F1]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5 p-6">
          {selectedBouquet ? (
            <div className="flex items-center gap-4 rounded-2xl border border-[#5B2A86]/15 bg-white/55 p-3.5">
              <div className="h-20 w-20 shrink-0 rounded-xl bg-[#E7D7F1]/70 p-1">
                <BouquetPicture
                  bouquetId={selectedBouquet.id}
                  alt={selectedBouquet.chapterTitle}
                  sizes="96px"
                  imgClassName="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono-label text-[10px] text-[#5B2A86]/80">
                  {selectedBouquet.madeFor}
                </p>
                <p className="font-display italic text-xl text-[#5B2A86] mt-0.5">
                  {selectedBouquet.priceDisplay}
                </p>
                <p className="text-xs text-[#2A1140]/70 truncate mt-0.5">
                  {selectedBouquet.wrapAndRibbon}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#5B2A86]/15 bg-white/55 p-4">
              <p className="font-mono-label text-[10px] text-[#5B2A86] mb-2">
                OR PICK ONE OF OUR 7 BOUQUETS
              </p>
              <div className="flex flex-wrap gap-1.5">
                {BOUQUETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => openBouquetOrder(b.id)}
                    className="rounded-full border border-[#5B2A86]/25 bg-[#E7D7F1]/70 px-2.5 py-1 text-xs font-medium text-[#5B2A86] hover:bg-[#5B2A86] hover:text-white transition"
                  >
                    {b.number} {b.chapterTitle.replace('The ', '')}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isCustom && (
            <div>
              <label
                htmlFor="custom-notes"
                className="font-mono-label block text-[11px] text-[#5B2A86] mb-1.5"
              >
                Preferred flowers, wrap &amp; colours
              </label>
              <textarea
                id="custom-notes"
                rows={3}
                required
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="e.g., Lavender lilies, two sunflowers, dusty pink satin ribbon"
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/80 px-3.5 py-2.5 text-base sm:text-sm text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="card-message"
              className="font-mono-label block text-[11px] text-[#5B2A86] mb-1.5"
            >
              What will you say? (Gift card note)
            </label>
            <textarea
              id="card-message"
              rows={3}
              value={cardMessage}
              onChange={(e) => setCardMessage(e.target.value)}
              placeholder="Write your message for the card"
              className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/80 px-3.5 py-2.5 text-base sm:text-sm text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="delivery-date"
                className="font-mono-label block text-[11px] text-[#5B2A86] mb-1.5"
              >
                Delivery Date
              </label>
              <input
                id="delivery-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/80 px-3.5 py-2.5 text-base sm:text-sm text-[#2A1140] focus:border-[#5B2A86] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="delivery-city"
                className="font-mono-label block text-[11px] text-[#5B2A86] mb-1.5"
              >
                City
              </label>
              <select
                id="delivery-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/80 px-3.5 py-2.5 text-base sm:text-sm text-[#2A1140] focus:border-[#5B2A86] focus:outline-none"
              >
                {SITE_CONFIG.deliveryCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="customer-name"
                className="font-mono-label block text-[11px] text-[#5B2A86] mb-1.5"
              >
                Your Name
              </label>
              <input
                id="customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ayesha"
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/80 px-3.5 py-2.5 text-base sm:text-sm text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="customer-phone"
                className="font-mono-label block text-[11px] text-[#5B2A86] mb-1.5"
              >
                Phone / WhatsApp
              </label>
              <input
                id="customer-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="03XX XXXXXXX"
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/80 px-3.5 py-2.5 text-base sm:text-sm text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
              />
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#2A1140]/70">
            No online card payment needed—Meena confirms availability, custom touches, and
            cash-on-delivery / bank transfer directly with you on WhatsApp.
          </p>

          <button
            type="submit"
            className="mt-auto w-full rounded-full bg-[#5B2A86] px-6 py-3.5 font-mono-label text-xs text-[#F7F0FC] transition-[background-color,transform] duration-200 ease-in-out hover:bg-[#4A2070] active:scale-[0.99]"
          >
            SEND ORDER ON WHATSAPP →
          </button>

          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-center font-mono-label text-[10px] text-[#5B2A86]/80 underline underline-offset-4 hover:text-[#5B2A86]"
          >
            {submittedUrl
              ? 'TAP HERE IF WHATSAPP DID NOT OPEN'
              : 'OR PREVIEW DIRECT WHATSAPP LINK →'}
          </a>
        </form>
      </div>
    </div>
  );
}

export function OrderDrawer() {
  const orderTarget = useSceneStore((s) => s.orderTarget);
  if (!orderTarget) return null;

  const targetKey =
    orderTarget.kind === 'bouquet' ? `b-${orderTarget.bouquetId}` : 'custom';

  return <OrderDrawerContent key={targetKey} orderTarget={orderTarget} />;
}
