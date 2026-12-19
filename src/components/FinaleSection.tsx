'use client';

import React from 'react';
import { BOUQUETS, SITE_CONFIG } from '@/data/content';
import { useSceneStore } from '@/store/useSceneStore';
import { BouquetPicture } from './BouquetPicture';
import { EverbloomWordmark, HandDrawnBouquetDoodle } from './BrandMarks';

function FinaleSectionInner() {
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);
  const openCustomOrder = useSceneStore((s) => s.openCustomOrder);

  return (
    <div className="relative z-20 w-full bg-[#E7D7F1] text-[#2A1140]">
      {/* The Atelier */}
      <section
        id="atelier"
        aria-label="Everbloom Atelier"
        className="lower-section mx-auto max-w-[1280px] px-5 pt-24 pb-16 md:px-8 md:pt-28 md:pb-20 border-b border-[#5B2A86]/12"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7">
            <p className="t-label text-[#5B2A86] mb-4">
              {SITE_CONFIG.atelier.eyebrow}
            </p>
            <h2 className="t-title text-[#2A1140]">
              <span className="block">{SITE_CONFIG.atelier.headlineLine1}</span>
              <span className="t-accent-inline block text-[#5B2A86]">
                {SITE_CONFIG.atelier.headlineLine2}
              </span>
            </h2>
            <p className="t-body mt-4 max-w-xl text-[#2A1140]/80">
              {SITE_CONFIG.atelier.body}
            </p>
          </div>

          <div className="md:col-span-5 flex flex-col gap-3 rounded-2xl border border-dashed border-[#5B2A86]/30 bg-[#F6EFFB] p-6">
            <div className="flex items-center justify-between">
              <span className="t-label text-[#5B2A86]">
                Everbloom Craft Notes
              </span>
              <HandDrawnBouquetDoodle className="h-9 w-9 text-[#5B2A86]" />
            </div>
            {SITE_CONFIG.atelier.highlights.map((h) => (
              <div
                key={h.label}
                className="flex items-baseline justify-between gap-4 border-t border-[#5B2A86]/15 pt-2.5"
              >
                <span className="t-label text-[#5B2A86]/80">
                  {h.label}
                </span>
                <span className="t-detail-value text-sm text-right text-[#2A1140]">
                  {h.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* All Seven Bouquets Grid + Closing CTA */}
      <section
        id="finale"
        aria-label="All seven bouquets lineup"
        className="lower-section mx-auto max-w-[1280px] px-5 pt-16 pb-20 md:px-8 md:pt-20 md:pb-24"
      >
        <div className="text-center">
          <p className="t-label text-[#5B2A86]">
            {SITE_CONFIG.finale.eyebrow}
          </p>
          <h2 className="t-title mt-3 text-[#2A1140]">
            <span>{SITE_CONFIG.finale.headlineLine1} </span>
            <span className="t-accent-inline text-[#5B2A86] block sm:inline">
              {SITE_CONFIG.finale.headlineLine2}
            </span>
          </h2>
          <p className="t-body mx-auto mt-3.5 max-w-lg text-[#2A1140]/75">
            {SITE_CONFIG.finale.body}
          </p>
        </div>

        {/* Mobile: horizontal scroll-snap row (~40vw cards so ~2.3 show, equal padding); Desktop/Tablet: grid */}
        <div className="no-scrollbar mt-12 -mx-5 flex gap-3 overflow-x-auto px-5 snap-x snap-mandatory sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 sm:gap-4 sm:overflow-visible items-stretch">
          {BOUQUETS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => openBouquetOrder(b.id)}
              className="group w-[40vw] shrink-0 snap-start sm:w-auto flex flex-col justify-between rounded-2xl border border-[#5B2A86]/12 bg-[#F6EFFB] p-3 sm:p-4 text-center transition-[background-color,border-color,transform] duration-300 ease-[var(--ease-soft)] hover:bg-[#FCF9FF] hover:border-[#5B2A86]/28 active:scale-[0.98] touch-manipulation"
            >
              <div className="flex h-40 sm:h-48 w-full flex-col items-center justify-end">
                <BouquetPicture
                  bouquetId={b.id}
                  alt={b.chapterTitle}
                  sizes="(max-width: 639px) 44vw, (max-width: 1023px) 28vw, 180px"
                  className="flex flex-1 min-h-0 w-full items-end justify-center"
                  imgClassName="max-h-full max-w-full w-auto object-contain"
                />
                <div
                  aria-hidden="true"
                  className="-mt-1.5 h-2.5 w-[50%] rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(42,17,64,0.20) 0%, transparent 75%)',
                  }}
                />
              </div>

              <div className="mt-3 flex w-full min-w-0 flex-col items-center">
                <span className="t-card-title min-h-[2.4rem] w-full flex items-center justify-center text-[#2A1140]">
                  {b.chapterTitle}
                </span>
                <span className="t-card-price text-[#5B2A86] mt-1">
                  {b.priceDisplay}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Closing Call-to-Action Band */}
        <div className="mt-16 rounded-2xl border border-[#5B2A86]/12 bg-[#F6EFFB] px-6 py-12 text-center">
          <h3 className="t-title text-[#2A1140]">
            <span>{SITE_CONFIG.finale.subline} </span>
            <span className="t-accent-inline text-[#5B2A86]">
              {SITE_CONFIG.finale.sublineScript}
            </span>
          </h3>
          <p className="t-body mx-auto mt-3 max-w-md text-[#2A1140]/75">
            Pick any of our seven signature bouquets or request your own colour palette, delivered across Pakistan with your exact note.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openBouquetOrder(BOUQUETS[0].id)}
              className="t-button min-h-[48px] w-full sm:w-auto rounded-full bg-[#5B2A86] px-7 py-3.5 text-[#F7F0FC] transition-[background-color,transform] duration-300 ease-[var(--ease-soft)] hover:bg-[#4A2070] active:scale-[0.98] touch-manipulation"
            >
              {SITE_CONFIG.finale.ctaLabel} →
            </button>
            <button
              type="button"
              onClick={openCustomOrder}
              className="t-button min-h-[48px] w-full sm:w-auto rounded-full border border-[#5B2A86]/25 bg-white px-6 py-3.5 text-[#5B2A86] transition-[background-color,transform] duration-300 ease-[var(--ease-soft)] hover:bg-[#E7D7F1]/50 active:scale-[0.98] touch-manipulation"
            >
              {SITE_CONFIG.finale.customCtaLabel}
            </button>
          </div>
        </div>
      </section>

      {/* Footer in --brand-purple-dark (#3D1766) */}
      <footer className="lower-footer relative z-20 bg-[#3D1766] text-[#E7D7F1] px-5 pt-12 pb-[max(72px,env(safe-area-inset-bottom))] md:px-8 md:pb-24">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <EverbloomWordmark showDoodle className="text-[#E7D7F1]" />
            <p className="t-label mt-3 text-[#D5B8E4]">
              {SITE_CONFIG.brand.tagline} · {SITE_CONFIG.brand.est}
            </p>
          </div>

          <div className="flex flex-col items-center md:items-end gap-1 text-[15px] sm:text-sm md:pr-20">
            <a
              href={SITE_CONFIG.brand.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center hover:text-white underline underline-offset-4 decoration-[#9A7BC8] touch-manipulation"
            >
              Instagram: {SITE_CONFIG.brand.instagramHandle}
            </a>
            <a
              href={`mailto:${SITE_CONFIG.brand.email}`}
              className="min-h-[44px] inline-flex items-center hover:text-white underline underline-offset-4 decoration-[#9A7BC8] touch-manipulation"
            >
              {SITE_CONFIG.brand.email}
            </a>
            <button
              type="button"
              onClick={() => openBouquetOrder(BOUQUETS[0].id)}
              className="t-button min-h-[44px] mt-1 inline-flex items-center gap-2 rounded-full bg-[#5B2A86] px-5 py-2.5 text-white border border-[#9A7BC8]/40 transition-colors duration-300 ease-[var(--ease-soft)] hover:bg-[#6C059E] active:scale-[0.98] touch-manipulation"
            >
              Order by Email →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export const FinaleSection = React.memo(FinaleSectionInner);
