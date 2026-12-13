'use client';

import React from 'react';
import { BOUQUETS, SITE_CONFIG } from '@/data/content';
import { buildWhatsAppLink } from '@/lib/order';
import { useSceneStore } from '@/store/useSceneStore';
import { BouquetPicture } from './BouquetPicture';
import { EverbloomWordmark, HandDrawnBouquetDoodle } from './BrandMarks';

export function FinaleSection() {
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);
  const openCustomOrder = useSceneStore((s) => s.openCustomOrder);
  const setCursorMode = useSceneStore((s) => s.setCursorMode);

  return (
    <div className="relative z-20 w-full bg-[#E7D7F1] text-[#2A1140]">
      {/* Vertical Page 1: The Atelier + 7-Bouquet Lineup Grid */}
      <section
        id="atelier"
        aria-label="Everbloom Atelier"
        className="mx-auto max-w-5xl px-6 pt-24 pb-16 sm:px-10 sm:pt-28 sm:pb-20 border-b border-[#5B2A86]/12"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7">
            <div className="flex items-center gap-3 mb-3">
              <span className="font-mono-label text-[11px] text-[#5B2A86]">
                {SITE_CONFIG.atelier.eyebrow}
              </span>
              <span className="sketch-rule w-12 text-[#5B2A86]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-4xl sm:text-5xl leading-[0.98] text-[#2A1140]">
              <span className="block">{SITE_CONFIG.atelier.headlineLine1}</span>
              <span className="font-script block text-[1.15em] text-[#5B2A86]">
                {SITE_CONFIG.atelier.headlineLine2}
              </span>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#2A1140]/80">
              {SITE_CONFIG.atelier.body}
            </p>
          </div>

          <div className="md:col-span-5 flex flex-col gap-3 rounded-3xl border border-dashed border-[#5B2A86]/35 bg-[#F6EFFB] p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] text-[#5B2A86]">
                EVERBLOOM CRAFT NOTES
              </span>
              <HandDrawnBouquetDoodle className="h-9 w-9 text-[#5B2A86]" />
            </div>
            {SITE_CONFIG.atelier.highlights.map((h) => (
              <div
                key={h.label}
                className="flex items-baseline justify-between gap-4 border-t border-[#5B2A86]/15 pt-2.5"
              >
                <span className="font-mono-label text-[10px] text-[#5B2A86]/80">
                  {h.label}
                </span>
                <span className="text-sm font-medium text-right text-[#2A1140]">
                  {h.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vertical Page 2: Seven Ways Lineup Grid + Closing CTA + Footer */}
      <section
        id="finale"
        aria-label="All seven bouquets lineup"
        className="mx-auto max-w-[1400px] px-4 pt-16 pb-20 sm:px-8 sm:pt-20 sm:pb-24"
      >
        <div className="text-center">
          <p className="font-mono-label text-[11px] text-[#5B2A86]">
            {SITE_CONFIG.finale.eyebrow}
          </p>
          <h2 className="font-display mt-2 text-4xl sm:text-6xl leading-[0.96] text-[#2A1140]">
            <span>{SITE_CONFIG.finale.headlineLine1} </span>
            <span className="font-script text-[1.12em] text-[#5B2A86] block sm:inline">
              {SITE_CONFIG.finale.headlineLine2}
            </span>
          </h2>
          <p className="mx-auto mt-3.5 max-w-lg text-sm sm:text-base text-[#2A1140]/75">
            {SITE_CONFIG.finale.body}
          </p>
        </div>

        {/* Consistent 7-Card Bouquet Grid — uniform surface, padding, image box & alignment */}
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-4 items-stretch">
          {BOUQUETS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => openBouquetOrder(b.id)}
              onMouseEnter={() => setCursorMode('interactive')}
              onMouseLeave={() => setCursorMode('default')}
              className="group flex flex-col justify-between rounded-2xl border border-[#5B2A86]/12 bg-[#F6EFFB] p-4 text-center transition-[background-color,border-color,transform] duration-200 ease-in-out hover:bg-[#FCF9FF] hover:border-[#5B2A86]/28 active:scale-[0.98]"
            >
              <div className="flex h-40 sm:h-48 w-full flex-col items-center justify-end">
                <BouquetPicture
                  bouquetId={b.id}
                  alt={b.chapterTitle}
                  sizes="(max-width: 639px) 44vw, (max-width: 1023px) 28vw, 190px"
                  className="flex flex-1 min-h-0 w-full items-end justify-center"
                  imgClassName="max-h-full max-w-full w-auto object-contain transition-transform duration-200 ease-in-out"
                />
                <div
                  aria-hidden="true"
                  className="-mt-1.5 h-2.5 w-[50%] rounded-full blur-[3px]"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(42,17,64,0.22) 0%, transparent 78%)',
                  }}
                />
              </div>

              <div className="mt-3 flex flex-col items-center">
                <span className="font-mono-label tabular-nums text-[10px] text-[#5B2A86]/75">
                  {b.number}
                </span>
                <span className="font-display mt-0.5 min-h-[2.4rem] flex items-center justify-center text-sm sm:text-[15px] leading-tight text-[#2A1140]">
                  {b.chapterTitle}
                </span>
                <span className="font-display italic tabular-nums text-sm text-[#5B2A86] mt-0.5">
                  {b.priceDisplay}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Closing Call-to-Action Band */}
        <div className="mt-16 rounded-2xl border border-[#5B2A86]/12 bg-[#F6EFFB] px-6 py-12 text-center">
          <h3 className="font-display text-3xl sm:text-5xl text-[#2A1140] leading-none">
            <span>{SITE_CONFIG.finale.subline} </span>
            <span className="font-script text-[1.15em] text-[#5B2A86]">
              {SITE_CONFIG.finale.sublineScript}
            </span>
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#2A1140]/75">
            Pick any of our seven signature bouquets or request your own colour palette—delivered across Pakistan with your exact note.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => openBouquetOrder(BOUQUETS[0].id)}
              onMouseEnter={() => setCursorMode('interactive')}
              onMouseLeave={() => setCursorMode('default')}
              className="rounded-full bg-[#5B2A86] px-7 py-3.5 font-mono-label text-xs text-[#F7F0FC] transition-[background-color,transform] duration-200 ease-in-out hover:bg-[#4A2070] active:scale-[0.98]"
            >
              {SITE_CONFIG.finale.ctaLabel} →
            </button>
            <button
              type="button"
              onClick={openCustomOrder}
              onMouseEnter={() => setCursorMode('interactive')}
              onMouseLeave={() => setCursorMode('default')}
              className="rounded-full border border-[#5B2A86]/25 bg-white px-6 py-3.5 font-mono-label text-xs text-[#5B2A86] transition-[background-color,transform] duration-200 ease-in-out hover:bg-[#E7D7F1]/50 active:scale-[0.98]"
            >
              {SITE_CONFIG.finale.customCtaLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Footer in --brand-purple-dark (#3D1766) */}
      <footer className="relative z-20 bg-[#3D1766] text-[#E7D7F1] px-6 pt-12 pb-28 sm:px-10 sm:pb-24">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <EverbloomWordmark showDoodle className="text-[#E7D7F1]" />
            <p className="font-mono-label mt-3 text-[11px] text-[#D5B8E4]">
              {SITE_CONFIG.brand.tagline.toUpperCase()} · {SITE_CONFIG.brand.est}
            </p>
          </div>

          <div className="flex flex-col items-center md:items-end gap-2.5 text-sm md:pr-20">
            <a
              href={SITE_CONFIG.brand.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white underline underline-offset-4 decoration-[#9A7BC8]"
            >
              Instagram: {SITE_CONFIG.brand.instagramHandle}
            </a>
            <a
              href={`mailto:${SITE_CONFIG.brand.email}`}
              className="hover:text-white underline underline-offset-4 decoration-[#9A7BC8]"
            >
              {SITE_CONFIG.brand.email}
            </a>
            <a
              href={buildWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#5B2A86] px-4 py-2 font-mono-label text-[11px] text-white border border-[#9A7BC8]/40 transition-colors duration-250 ease-in-out hover:bg-[#6C059E]"
            >
              WhatsApp: {SITE_CONFIG.brand.whatsappDisplay} →
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
