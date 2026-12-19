'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BOUQUETS, SITE_CONFIG } from '@/data/content';
import {
  buildOrderEmailLinks,
  copyTextToClipboard,
  getDeliveryDateBounds,
  openOrderEmail,
  validateDeliveryDate,
} from '@/lib/order';
import { type OrderTarget, useSceneStore } from '@/store/useSceneStore';
import { BouquetPicture } from './BouquetPicture';

interface FieldErrors {
  customNotes?: string;
  deliveryDate?: string;
  city?: string;
  customerName?: string;
}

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
  const [customNotes, setCustomNotes] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [closing, setClosing] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const touchStartYRef = useRef<number | null>(null);

  const dateBounds = getDeliveryDateBounds();

  const handleClose = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(() => closeOrderDrawer(), 320);
  };

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onViewportResize = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardInset(inset);
    };
    vv.addEventListener('resize', onViewportResize);
    vv.addEventListener('scroll', onViewportResize);
    return () => {
      vv.removeEventListener('resize', onViewportResize);
      vv.removeEventListener('scroll', onViewportResize);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setClosing(true);
        window.setTimeout(() => closeOrderDrawer(), 320);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeOrderDrawer]);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (isCustom && !customNotes.trim()) {
      next.customNotes = 'Please share the flowers, colours, or wrap you would like.';
    }
    const dateError = validateDeliveryDate(deliveryDate);
    if (dateError) {
      next.deliveryDate = dateError;
    }
    if (!city.trim()) {
      next.city = 'Please choose a delivery city.';
    }
    if (!customerName.trim()) {
      next.customerName = 'Please enter your name so Meena knows who is ordering.';
    }
    return next;
  };

  const links = buildOrderEmailLinks({
    bouquetName: isCustom
      ? 'Custom Chenille Bouquet'
      : selectedBouquet?.chapterTitle || 'Everbloom Bouquet',
    priceAmount: isCustom
      ? 'Custom quote'
      : (selectedBouquet?.price ?? 0).toLocaleString('en-PK'),
    cardMessage,
    deliveryDate,
    city,
    customerName,
    isCustom,
    customNotes,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitted(true);
    openOrderEmail(links);
  };

  const handleCopyDetails = async () => {
    const ok = await copyTextToClipboard(links.plainText);
    if (ok) {
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2400);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-drawer-title"
    >
      <div
        aria-hidden="true"
        onClick={handleClose}
        className={`absolute inset-0 bg-[rgba(30,12,50,0.45)] ${
          closing ? 'drawer-backdrop-close' : 'drawer-backdrop-open'
        }`}
      />
      <div
        onTouchStart={(e) => {
          touchStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(e) => {
          if (touchStartYRef.current === null || window.innerWidth >= 640) return;
          const dy = (e.touches[0]?.clientY ?? 0) - touchStartYRef.current;
          if (dy > 80) {
            touchStartYRef.current = null;
            handleClose();
          }
        }}
        style={
          keyboardInset > 0
            ? { paddingBottom: `${keyboardInset}px` }
            : undefined
        }
        className={`relative flex max-h-[92dvh] sm:max-h-none sm:h-[100dvh] w-full sm:max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-none sm:rounded-l-2xl bg-[#E7D7F1] text-[#2A1140] shadow-lg border-t sm:border-t-0 sm:border-l border-[#5B2A86]/15 pb-[env(safe-area-inset-bottom)] ${
          closing ? 'drawer-panel-close' : 'drawer-panel-open'
        }`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <div className="h-1.5 w-12 rounded-full bg-[#5B2A86]/25" />
        </div>

        <div className="shrink-0 flex items-center justify-between border-b border-[#5B2A86]/15 bg-[#E7D7F1] px-5 py-3.5 sm:px-6 sm:py-4">
          <div>
            <p className="t-label text-[#5B2A86]">
              Email order
            </p>
            <h2 id="order-drawer-title" className="t-title text-2xl text-[#2A1140] mt-0.5">
              {isCustom ? 'Custom Bouquet' : selectedBouquet?.chapterTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close order drawer"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#5B2A86]/25 text-[#5B2A86] transition-colors duration-300 ease-[var(--ease-soft)] hover:bg-[#5B2A86] hover:text-[#E7D7F1] touch-manipulation active:scale-[0.95]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 min-h-0 flex-col overflow-y-auto overscroll-contain">
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            {selectedBouquet ? (
              <div className="flex items-center gap-4 rounded-2xl border border-[#5B2A86]/15 bg-white/60 p-3.5">
                <div className="h-20 w-20 shrink-0 rounded-xl bg-[#E7D7F1]/70 p-1">
                  <BouquetPicture
                    bouquetId={selectedBouquet.id}
                    alt={selectedBouquet.chapterTitle}
                    sizes="96px"
                    priority
                    className="flex h-full w-full items-center justify-center"
                    imgClassName="max-h-full max-w-full w-auto object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="t-label text-[#5B2A86]/80">
                    {selectedBouquet.madeFor}
                  </p>
                  <p className="t-price text-xl text-[#5B2A86] mt-0.5">
                    {selectedBouquet.priceDisplay}
                  </p>
                  <p className="text-xs text-[#2A1140]/70 truncate mt-0.5">
                    {selectedBouquet.wrapAndRibbon}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#5B2A86]/15 bg-white/60 p-4">
                <p className="font-ui-label text-[#5B2A86] mb-2">
                  Or pick one of our seven bouquets
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {BOUQUETS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => openBouquetOrder(b.id)}
                      className="min-h-[36px] rounded-full border border-[#5B2A86]/25 bg-[#E7D7F1]/75 px-3 py-1 text-xs font-semibold text-[#5B2A86] transition-colors duration-200 hover:bg-[#5B2A86] hover:text-white touch-manipulation"
                    >
                      {b.chapterTitle.replace('The ', '')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isCustom && (
              <div>
                <label
                  htmlFor="custom-notes"
                  className="font-ui-label block text-[#5B2A86] mb-1.5"
                >
                  Preferred flowers, wrap &amp; colours
                </label>
                <textarea
                  id="custom-notes"
                  rows={3}
                  value={customNotes}
                  onChange={(e) => {
                    setCustomNotes(e.target.value);
                    if (errors.customNotes) setErrors((p) => ({ ...p, customNotes: undefined }));
                  }}
                  placeholder="e.g., Lavender lilies, two sunflowers, dusty pink satin ribbon"
                  className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
                />
                {errors.customNotes && (
                  <p className="mt-1 text-xs text-[#8E1E3A]">{errors.customNotes}</p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="card-message"
                className="font-ui-label block text-[#5B2A86] mb-1.5"
              >
                Gift card note
              </label>
              <textarea
                id="card-message"
                rows={3}
                value={cardMessage}
                onChange={(e) => setCardMessage(e.target.value)}
                placeholder="Write your message for the card"
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="delivery-date"
                  className="font-ui-label block text-[#5B2A86] mb-1.5"
                >
                  Delivery date
                </label>
                <input
                  id="delivery-date"
                  type="date"
                  min={dateBounds.min}
                  max={dateBounds.max}
                  value={deliveryDate}
                  onChange={(e) => {
                    setDeliveryDate(e.target.value);
                    if (errors.deliveryDate) setErrors((p) => ({ ...p, deliveryDate: undefined }));
                  }}
                  className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-[#2A1140] focus:border-[#5B2A86] focus:outline-none"
                />
                {errors.deliveryDate && (
                  <p className="mt-1 text-xs text-[#8E1E3A]">{errors.deliveryDate}</p>
                )}
              </div>
              <div>
                <label
                  htmlFor="delivery-city"
                  className="font-ui-label block text-[#5B2A86] mb-1.5"
                >
                  City
                </label>
                <select
                  id="delivery-city"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                  }}
                  className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-[#2A1140] focus:border-[#5B2A86] focus:outline-none"
                >
                  {SITE_CONFIG.deliveryCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.city && (
                  <p className="mt-1 text-xs text-[#8E1E3A]">{errors.city}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="customer-name"
                className="font-ui-label block text-[#5B2A86] mb-1.5"
              >
                Your name
              </label>
              <input
                id="customer-name"
                type="text"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (errors.customerName) setErrors((p) => ({ ...p, customerName: undefined }));
                }}
                placeholder="Ayesha"
                className="w-full rounded-xl border border-[#5B2A86]/20 bg-white/85 px-3.5 py-2.5 text-[16px] text-[#2A1140] placeholder:text-[#2A1140]/45 focus:border-[#5B2A86] focus:outline-none"
              />
              {errors.customerName && (
                <p className="mt-1 text-xs text-[#8E1E3A]">{errors.customerName}</p>
              )}
            </div>

            <p className="text-[13px] leading-relaxed text-[#2A1140]/75">
              No online payment needed. Meena replies to your email to confirm availability and payment details.
            </p>

            {submitted && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-[#5B2A86]/25 bg-white/85 p-3.5 text-left text-[13px] leading-snug text-[#5B2A86] font-semibold"
              >
                Your email is ready. Press Send in your mail app to place the order.
              </div>
            )}
          </div>

          {/* Sticky bottom action bar + 3 fallback links */}
          <div className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t border-[#5B2A86]/15 bg-[#E7D7F1] px-5 py-3.5 sm:px-6 sm:py-4">
            <button
              type="submit"
              className="t-button min-h-[48px] w-full rounded-full bg-[#5B2A86] px-6 py-3 text-[#F7F0FC] transition-[background-color,transform] duration-300 ease-[var(--ease-soft)] hover:bg-[#4A2070] active:scale-[0.98] touch-manipulation"
            >
              Send order by email
            </button>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-0.5 text-[12px] font-semibold text-[#5B2A86]">
              <a
                href={links.mailtoUrl}
                className="min-h-[36px] inline-flex items-center underline underline-offset-4 hover:text-[#3D1766] touch-manipulation"
              >
                Open in my mail app
              </a>
              <a
                href={links.gmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] inline-flex items-center underline underline-offset-4 hover:text-[#3D1766] touch-manipulation"
              >
                Open in Gmail
              </a>
              <button
                type="button"
                onClick={handleCopyDetails}
                className="min-h-[36px] inline-flex items-center underline underline-offset-4 hover:text-[#3D1766] touch-manipulation"
              >
                {copiedNotice ? 'Copied!' : 'Copy order details'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function OrderDrawer() {
  const orderTarget = useSceneStore((s) => s.orderTarget);
  if (!orderTarget) return null;

  const targetKey =
    orderTarget.kind === 'bouquet' ? `b-${orderTarget.bouquetId}` : 'custom';

  return <OrderDrawerContent key={targetKey} orderTarget={orderTarget} />;
}
