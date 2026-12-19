'use client';

import React, { useState } from 'react';
import type { BouquetChapter } from '@/data/content';
import { useSceneStore } from '@/store/useSceneStore';
import { BouquetPicture } from './BouquetPicture';

interface ChapterSectionProps {
  bouquet: BouquetChapter;
  isActive: boolean;
  isPriorityImage: boolean;
  variant: 'desktop-media' | 'desktop-text' | 'mobile';
}

const DESKTOP_GRID_STYLE: React.CSSProperties = {
  gridTemplateColumns: 'minmax(300px, 32%) 1fr minmax(220px, 22%)',
  gap: 'clamp(16px, 2.5vw, 36px)',
};

/**
 * Shared bouquet screen:
 * - desktop (>=1024px): strict 3-zone grid (left text, center 1fr bouquet, right details)
 *   making text/bouquet overlap mathematically impossible.
 * - tablet & mobile (<1024px): single column, bouquet on top at max 46dvh.
 */
function ChapterSectionInner({
  bouquet,
  isActive,
  isPriorityImage,
  variant,
}: ChapterSectionProps) {
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);
  const [shaking, setShaking] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const handleShake = () => {
    setShaking(false);
    requestAnimationFrame(() => {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 450);
    });
  };

  const priceChipStyle: React.CSSProperties = {
    color: bouquet.palette.mode === 'dark' ? '#E7D7F1' : 'var(--brand-purple-deep)',
    backgroundColor:
      bouquet.palette.mode === 'dark'
        ? 'rgba(91, 42, 134, 0.52)'
        : 'rgba(231, 215, 241, 0.78)',
  };

  if (variant === 'mobile') {
    return (
      <section
        id={`chapter-${bouquet.number}`}
        data-chapter-mobile={bouquet.index}
        aria-label={bouquet.chapterTitle}
        className="chapter-mobile-slide relative flex min-h-[100svh] w-screen shrink-0 snap-center snap-always flex-col justify-center px-5 pt-[max(72px,env(safe-area-inset-top))] pb-[max(76px,env(safe-area-inset-bottom))]"
        style={{
          scrollSnapStop: 'always',
          color: bouquet.palette.text,
        }}
      >
        <div className="chapter-mobile-grid flex w-full flex-col">
          <div className="chapter-mobile-bouquet relative flex h-[46dvh] w-full items-end justify-center mb-4">
            <div
              aria-hidden="true"
              className="t-ghost pointer-events-none select-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center"
              style={{
                fontSize: 'clamp(3rem, 16vw, 5.8rem)',
                color: bouquet.palette.accent,
                opacity: 0.07,
              }}
            >
              {bouquet.ghostWord}
            </div>

            <button
              type="button"
              data-bouquet-interactive="true"
              onClick={handleShake}
              aria-label={`${bouquet.chapterTitle} bouquet`}
              className="relative z-10 flex h-full w-full flex-col items-center justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7BC8] rounded-2xl touch-manipulation active:scale-[0.98] transition-transform duration-150"
            >
              <div className={`flex h-full min-h-0 w-full items-end justify-center ${shaking ? 'bouquet-shaking' : 'bouquet-float'}`}>
                <BouquetPicture
                  bouquetId={bouquet.id}
                  alt={`${bouquet.chapterTitle}, ${bouquet.flowers.join(', ')}`}
                  sizes="(max-width: 767px) 82vw, 44vw"
                  priority={isPriorityImage}
                  className="flex h-full max-w-[82vw] md:max-w-full items-end justify-center"
                  imgClassName="max-h-full max-w-[82vw] md:max-w-full h-full w-auto object-contain object-bottom select-none"
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none -mt-1.5 h-3 w-[44%] max-w-[160px] shrink-0 rounded-full"
                style={{
                  background:
                    bouquet.palette.mode === 'dark'
                      ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.48) 0%, transparent 75%)'
                      : 'radial-gradient(ellipse at center, rgba(28,16,38,0.24) 0%, transparent 75%)',
                }}
              />
            </button>
          </div>

          <div className="chapter-mobile-copy relative z-10 flex flex-col items-start">
            <p
              className="t-label mb-4"
              style={{ color: bouquet.palette.purpleInk }}
            >
              {bouquet.chapterTitle}
            </p>

            <h2
              className="t-display max-w-[13ch]"
              style={{ color: bouquet.palette.text }}
            >
              <span className="block">{bouquet.headlineLine1}</span>
              <span
                className="t-accent block"
                style={{ color: bouquet.palette.accent }}
              >
                {bouquet.headlineLine2}
              </span>
            </h2>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <span
                className="t-price rounded-full px-3.5 py-1"
                style={priceChipStyle}
              >
                {bouquet.priceDisplay}
              </span>
              <span
                className="t-body"
                style={{ color: bouquet.palette.textMuted }}
              >
                {bouquet.madeFor}
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 w-full">
              <button
                type="button"
                onClick={() => openBouquetOrder(bouquet.id)}
                className="t-button min-h-[48px] w-full max-w-[320px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#5B2A86] px-5 text-[#F7F0FC] transition-[background-color,transform] duration-150 ease-[var(--ease-soft)] hover:bg-[#4A2070] active:scale-[0.97] touch-manipulation"
              >
                <span>Order this bouquet</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>

            <div className="mt-4 w-full max-w-[380px]">
              <button
                type="button"
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen((v) => !v)}
                className="t-button min-h-[48px] w-full flex items-center justify-between rounded-full px-5 select-none touch-manipulation active:scale-[0.98] transition-transform duration-150"
                style={{
                  backgroundColor:
                    bouquet.palette.mode === 'dark'
                      ? 'rgba(255, 255, 255, 0.12)'
                      : 'rgba(75, 31, 122, 0.10)',
                  border: `1px solid ${bouquet.palette.accent}`,
                  color: bouquet.palette.text,
                }}
              >
                <span>Details</span>
                <span
                  aria-hidden="true"
                  className="inline-block text-lg leading-none transition-transform duration-300 ease-[var(--ease-out)]"
                  style={{
                    transform: detailsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    color: bouquet.palette.accent,
                  }}
                >
                  ▾
                </span>
              </button>

              <div className="details-accordion" data-open={detailsOpen ? 'true' : 'false'}>
                <div>
                  <div
                    className="mt-2.5 flex flex-col gap-3 rounded-2xl px-4 py-3.5 text-[15px] leading-[1.5]"
                    style={{
                      backgroundColor:
                        bouquet.palette.mode === 'dark'
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(75, 31, 122, 0.06)',
                      border: `1px solid ${bouquet.palette.accent}`,
                    }}
                  >
                    <div>
                      <p className="t-label mb-0.5" style={{ color: bouquet.palette.textMuted }}>
                        In the bouquet
                      </p>
                      <p className="t-detail-value">{bouquet.flowers.join(' · ')}</p>
                    </div>
                    <div>
                      <p className="t-label mb-0.5" style={{ color: bouquet.palette.textMuted }}>
                        Wrap &amp; ribbon
                      </p>
                      <p className="t-detail-value">{bouquet.wrapAndRibbon}</p>
                    </div>
                    <div>
                      <p className="t-label mb-0.5" style={{ color: bouquet.palette.textMuted }}>
                        The card reads
                      </p>
                      <p className="t-card text-base text-balance">{bouquet.cardReads}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'desktop-media') {
    return (
      <div
        data-media-slide={bouquet.index}
        className="flex h-[100dvh] w-screen shrink-0 items-center justify-center px-8 pt-[72px] pb-[56px]"
      >
        <div
          className="mx-auto grid w-full max-w-[1280px] items-center"
          style={DESKTOP_GRID_STYLE}
        >
          {/* Zone 1 placeholder (left text) */}
          <div className="min-w-0" />

          {/* Zone 2 (1fr): Bouquet sits strictly inside center column */}
          <div className="relative flex h-[74dvh] max-h-[820px] min-h-[320px] min-w-0 w-full items-end justify-center">
            <div
              data-media-ghost="true"
              aria-hidden="true"
              className="t-ghost pointer-events-none select-none absolute left-1/2 top-1/2 z-0 whitespace-nowrap text-center"
              style={{
                fontSize: 'clamp(4rem, 10vw, 9rem)',
                color: bouquet.palette.accent,
                opacity: 0.07,
                transform: 'translate3d(-50%, -50%, 0)',
              }}
            >
              {bouquet.ghostWord}
            </div>

            <button
              type="button"
              data-bouquet-interactive="true"
              data-media-bouquet="true"
              onClick={handleShake}
              aria-label={`${bouquet.chapterTitle} bouquet`}
              className="relative z-10 flex h-full w-full flex-col items-center justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7BC8] rounded-3xl"
              style={{
                transform: 'translate3d(0, 0, 0) scale(1)',
              }}
            >
              <div
                className={`flex h-full min-h-0 w-full items-end justify-center ${
                  shaking ? 'bouquet-shaking' : isActive ? 'bouquet-float' : ''
                }`}
              >
                <BouquetPicture
                  bouquetId={bouquet.id}
                  alt={`${bouquet.chapterTitle}, ${bouquet.flowers.join(', ')}`}
                  sizes="(max-width: 1279px) 38vw, 560px"
                  priority={isPriorityImage}
                  className="flex h-full max-w-full items-end justify-center"
                  imgClassName="max-h-full max-w-full h-full w-auto object-contain object-bottom select-none"
                />
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none -mt-2 h-4 w-[44%] max-w-[180px] shrink-0 rounded-full"
                style={{
                  background:
                    bouquet.palette.mode === 'dark'
                      ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.58) 0%, transparent 75%)'
                      : 'radial-gradient(ellipse at center, rgba(28,16,38,0.28) 0%, transparent 75%)',
                }}
              />
            </button>
          </div>

          {/* Zone 3 placeholder (right details) */}
          <div className="min-w-0" />
        </div>
      </div>
    );
  }

  // desktop-text: anchored in place inside the exact same 3-zone grid above the bouquet layer
  return (
    <article
      data-text-slide={bouquet.index}
      aria-label={bouquet.chapterTitle}
      aria-hidden={!isActive}
      className="pointer-events-none absolute inset-0 z-10 flex h-[100dvh] w-full items-center justify-center px-8 pt-[72px] pb-[56px]"
      style={{
        visibility: bouquet.index === 0 ? 'visible' : 'hidden',
      }}
    >
      <div
        className="mx-auto grid w-full max-w-[1280px] items-center"
        style={DESKTOP_GRID_STYLE}
      >
        {/* Zone 1: Left text block (exact alignment with Everbloom nav logo) */}
        <div className="flex min-w-0 max-w-full flex-col items-start">
          <p
            data-text-line="0"
            className="t-label mb-4"
            style={{
              color: bouquet.palette.purpleInk,
              opacity: bouquet.index === 0 ? 1 : 0,
            }}
          >
            {bouquet.chapterTitle}
          </p>

          <h2
            className="t-display max-w-[13ch]"
            style={{ color: bouquet.palette.text }}
          >
            <span
              data-text-line="1"
              className="block"
              style={{ opacity: bouquet.index === 0 ? 1 : 0 }}
            >
              {bouquet.headlineLine1}
            </span>
            <span
              data-text-line="2"
              className="t-accent block"
              style={{
                color: bouquet.palette.accent,
                opacity: bouquet.index === 0 ? 1 : 0,
              }}
            >
              {bouquet.headlineLine2}
            </span>
          </h2>

          <div
            data-text-line="3"
            className="mt-7 flex flex-wrap items-center gap-4 max-w-full"
            style={{ opacity: bouquet.index === 0 ? 1 : 0 }}
          >
            <span
              className="t-price rounded-full px-3.5 py-1"
              style={priceChipStyle}
            >
              {bouquet.priceDisplay}
            </span>
            <span
              className="t-body"
              style={{ color: bouquet.palette.textMuted }}
            >
              {bouquet.madeFor}
            </span>
          </div>

          <div
            data-text-line="4"
            className="mt-8"
            style={{ opacity: bouquet.index === 0 ? 1 : 0 }}
          >
            <button
              type="button"
              data-slide-cta="true"
              onClick={() => openBouquetOrder(bouquet.id)}
              className="t-button group inline-flex items-center gap-3 rounded-full bg-[#5B2A86] px-6 py-3 text-[#F7F0FC] border border-[#9A7BC8]/35 transition-[background-color,transform] duration-300 ease-[var(--ease-soft)] hover:bg-[#4A2070] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7D7F1]"
              style={{ pointerEvents: isActive ? 'auto' : 'none' }}
            >
              <span>Order this bouquet</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform duration-300 ease-[var(--ease-soft)] group-hover:translate-x-1"
              >
                →
              </span>
            </button>
          </div>
        </div>

        {/* Zone 2 placeholder (bouquet sits behind) */}
        <div className="min-w-0" />

        {/* Zone 3: Right details column (aligned to right edge of nav button) */}
        <div className="flex min-w-0 max-w-full flex-col items-start gap-6 self-start pt-8">
          <div data-text-line="2" style={{ opacity: bouquet.index === 0 ? 1 : 0 }}>
            <p className="t-label mb-1.5" style={{ color: bouquet.palette.textMuted }}>
              In the bouquet
            </p>
            <p className="t-detail-value" style={{ color: bouquet.palette.text }}>
              {bouquet.flowers.join(' · ')}
            </p>
          </div>

          <div data-text-line="3" style={{ opacity: bouquet.index === 0 ? 1 : 0 }}>
            <p className="t-label mb-1.5" style={{ color: bouquet.palette.textMuted }}>
              Wrap &amp; ribbon
            </p>
            <p className="t-detail-value" style={{ color: bouquet.palette.text }}>
              {bouquet.wrapAndRibbon}
            </p>
          </div>

          <div data-text-line="4" style={{ opacity: bouquet.index === 0 ? 1 : 0 }}>
            <p className="t-label mb-1.5" style={{ color: bouquet.palette.textMuted }}>
              The card reads
            </p>
            <p
              className="t-card"
              style={{ color: bouquet.palette.text }}
            >
              {bouquet.cardReads}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export const ChapterSection = React.memo(ChapterSectionInner);
