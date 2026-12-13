'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { BouquetChapter } from '@/data/content';
import { useSceneStore } from '@/store/useSceneStore';
import { BouquetPicture } from './BouquetPicture';

interface ChapterSectionProps {
  bouquet: BouquetChapter;
  isFirst?: boolean;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function ChapterSection({ bouquet, isFirst = false }: ChapterSectionProps) {
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);
  const triggerShake = useSceneStore((s) => s.triggerShake);
  const setCursorMode = useSceneStore((s) => s.setCursorMode);
  const chapterFloat = useSceneStore((s) => s.chapterFloat);
  const isHorizontalMode = useSceneStore((s) => s.isHorizontalMode);

  const floatRef = useRef<HTMLDivElement>(null);
  const shakeBoostRef = useRef(0);
  const [hoverHeld, setHoverHeld] = useState(false);

  const delta = chapterFloat - bouquet.index;
  const dist = Math.abs(delta);
  const isHeld = dist < 0.12;

  // Seam-safe text fade: outgoing text clears completely by dist = 0.36
  // before incoming text fades in, preventing headline/spec-list overlap at panel seams.
  const rawTextFade = isHorizontalMode
    ? Math.max(0, Math.min(1, 1 - Math.max(0, dist - 0.08) / 0.28))
    : 1;
  const textOpacity = easeInOut(rawTextFade);
  const textShiftX = isHorizontalMode ? delta * -28 : 0;

  // Clean bouquet transition (crossfade + slight scale/glide, zero blur-blob)
  const rawBouquetFade = isHorizontalMode
    ? Math.max(0.18, Math.min(1, 1 - Math.max(0, dist - 0.14) * 0.95))
    : 1;
  const bouquetOpacity = easeInOut(rawBouquetFade);
  const bouquetScale = isHorizontalMode
    ? 0.94 + easeInOut(Math.max(0, 1 - Math.min(1, dist))) * 0.06
    : 1;
  const bouquetGlideX = isHorizontalMode ? delta * -34 : 0;

  // X-axis ghost word parallax + fade out before dead-middle seam
  const ghostParallaxX = delta * -80;
  const ghostOpacity = isHorizontalMode
    ? easeInOut(Math.max(0, Math.min(1, 1 - Math.max(0, dist - 0.12) / 0.24)))
    : 1;

  // Constant gentle floating/bobbing loop during hold, smoothly blended down during transitions
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    const phaseOffset = bouquet.index * 1.15;

    const tick = (now: number) => {
      const el = floatRef.current;
      if (el) {
        const state = useSceneStore.getState();
        const curDist = Math.abs(state.chapterFloat - bouquet.index);
        const holdBlend = state.isHorizontalMode
          ? Math.max(0, Math.min(1, 1 - Math.max(0, curDist - 0.06) / 0.28))
          : 1;
        const smoothBlend = easeInOut(holdBlend);

        shakeBoostRef.current = Math.max(0, shakeBoostRef.current - 0.025);
        const t = now * 0.001;

        const bobY = Math.sin(t * 1.5 + phaseOffset) * 5.5 * smoothBlend;
        const swayDeg =
          Math.sin(t * 1.15 + phaseOffset) * 1.3 * smoothBlend +
          Math.sin(t * 18) * shakeBoostRef.current * 4.5;

        el.style.transform = `translate3d(0, ${bobY.toFixed(2)}px, 0) rotate(${swayDeg.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [bouquet.index]);

  const handleBouquetShake = (e: React.MouseEvent) => {
    if (!isHeld && isHorizontalMode) return;
    triggerShake(e.clientX, e.clientY);
    shakeBoostRef.current = 1.0;
  };

  return (
    <section
      id={`chapter-${bouquet.number}`}
      data-chapter-index={bouquet.index}
      aria-label={`Chapter ${bouquet.number}: ${bouquet.chapterTitle}`}
      style={
        {
          '--bouquet-scale': bouquet.bouquetScale,
          '--ghost-chars': Math.max(4, bouquet.ghostWord.length),
        } as React.CSSProperties
      }
      className="relative min-h-[100svh] md:h-[100svh] md:w-screen md:shrink-0 w-full flex items-start md:items-stretch overflow-hidden md:[contain:layout_style]"
    >
      {/* Reserved 72px top nav + 72px bottom pager row on desktop */}
      <div className="relative flex w-full items-start md:items-center px-4 pt-20 pb-24 sm:px-8 sm:pt-20 sm:pb-24 md:px-10 md:pt-[72px] md:pb-[72px] lg:px-16">
        {/* Shared 40% / 60% asymmetric desktop grid; mobile stack: headline -> bouquet -> price + CTA -> details */}
        <div className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-3 md:grid-cols-[40fr_60fr] md:items-center md:gap-0">
          {/* LEFT 40% BLOCK (display:contents on <768px so mobile reorders cleanly) */}
          <div className="contents md:flex md:flex-col md:items-start md:justify-center md:self-center relative z-20">
            {/* 1. Eyebrow + Headline */}
            <div
              className="order-1 relative z-20 flex flex-col items-start"
              style={{
                opacity: textOpacity,
                transform: `translate3d(${textShiftX.toFixed(1)}px, 0, 0)`,
              }}
            >
              <div className="flex items-center gap-3 mb-4">
                <span className="inline-flex items-center tabular-nums rounded-full bg-[#5B2A86] px-2.5 py-0.5 font-mono-label text-[11px] text-[#F7F0FC]">
                  N° {bouquet.number}
                </span>
                <span
                  className="sketch-rule w-10 sm:w-14"
                  style={{ color: 'var(--brand-purple-mid)' }}
                  aria-hidden="true"
                />
                <span
                  className="font-mono-label text-[11px]"
                  style={{ color: 'var(--chapter-purple-ink)' }}
                >
                  {bouquet.chapterTitle}
                </span>
              </div>

              <h2
                className="font-display text-[clamp(2.1rem,4.9vw,4.3rem)] leading-[0.95] tracking-[-0.02em]"
                style={{ color: 'var(--chapter-text)' }}
              >
                <span className="block">{bouquet.headlineLine1}</span>
                <span
                  className="font-script block text-[1.12em] font-semibold -mt-1 sm:-mt-2"
                  style={{ color: 'var(--chapter-accent)' }}
                >
                  {bouquet.headlineLine2}
                </span>
              </h2>
            </div>

            {/* 3. Price + Tagline + CTA (consistent 16 / 24 / 40px rhythm, aligned to left margin) */}
            <div
              className="order-3 md:order-2 relative z-20 flex flex-col items-start md:mt-6"
              style={{
                opacity: textOpacity,
                transform: `translate3d(${textShiftX.toFixed(1)}px, 0, 0)`,
              }}
            >
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span
                  className="font-display italic tabular-nums text-xl sm:text-3xl font-medium rounded-lg px-2 py-0.5"
                  style={{
                    color:
                      bouquet.palette.mode === 'dark'
                        ? '#E7D7F1'
                        : 'var(--brand-purple-deep)',
                    backgroundColor:
                      bouquet.palette.mode === 'dark'
                        ? 'rgba(91, 42, 134, 0.55)'
                        : 'rgba(231, 215, 241, 0.72)',
                  }}
                >
                  {bouquet.priceDisplay}
                </span>
                <span
                  className="text-sm sm:text-[15px]"
                  style={{ color: 'var(--chapter-text-muted)' }}
                >
                  {bouquet.madeFor}
                </span>
              </div>

              <div className="mt-3 md:mt-10 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openBouquetOrder(bouquet.id)}
                  onMouseEnter={() => setCursorMode('interactive')}
                  onMouseLeave={() => setCursorMode('default')}
                  className="group inline-flex items-center gap-3 rounded-full bg-[#5B2A86] px-5 py-2.5 md:px-6 md:py-3 font-mono-label text-[11px] text-[#F7F0FC] border border-[#9A7BC8]/35 transition-[background-color,transform] duration-200 ease-in-out hover:bg-[#4A2070] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7D7F1]"
                >
                  <span>ORDER THIS BOUQUET</span>
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-300 ease-in-out group-hover:translate-x-1"
                  >
                    →
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT 60% AREA: Shared Bouquet Box + Fixed-Width Details Column */}
          <div className="contents md:grid md:grid-cols-[minmax(0,1fr)_192px] lg:grid-cols-[minmax(0,1fr)_224px] md:items-center md:gap-5 lg:gap-7">
            {/* 2. Bouquet Box: identical fixed height across all 7 slides, normalized via --bouquet-scale, strictly above 72px bottom row */}
            <div className="order-2 md:order-1 relative flex items-end justify-center md:-ml-10 lg:-ml-14 md:h-[min(67vh,calc(100svh-164px))] w-full [--ghost-fit-w:84vw] md:[--ghost-fit-w:34vw] lg:[--ghost-fit-w:38vw]">
              {/* Watermark centered horizontally & vertically on the bouquet box, sized via min(fit-to-box-width, height cap) */}
              <div
                aria-hidden="true"
                className="ghost-word-sketch pointer-events-none absolute left-1/2 top-1/2 z-0 whitespace-nowrap text-center leading-none tracking-[-0.03em]"
                style={{
                  fontSize:
                    'clamp(2.8rem, min(calc(var(--ghost-fit-w) / (var(--ghost-chars) * 0.54)), 21vh), 12rem)',
                  transform: `translate3d(calc(-50% + ${ghostParallaxX.toFixed(1)}px), -50%, 0)`,
                  opacity: (0.065 * ghostOpacity).toFixed(3),
                  color: 'var(--chapter-text)',
                }}
              >
                {bouquet.ghostWord}
              </div>

              <button
                type="button"
                data-bouquet-interactive="true"
                onClick={handleBouquetShake}
                onMouseEnter={() => {
                  if (isHeld) {
                    setHoverHeld(true);
                    setCursorMode('bouquet');
                  }
                }}
                onMouseMove={() => {
                  if (isHeld) {
                    if (!hoverHeld) setHoverHeld(true);
                    setCursorMode('bouquet');
                  } else {
                    if (hoverHeld) setHoverHeld(false);
                    setCursorMode('default');
                  }
                }}
                onMouseLeave={() => {
                  setHoverHeld(false);
                  setCursorMode('default');
                }}
                aria-label={`${bouquet.chapterTitle} bouquet — click to gently shake petals`}
                style={{
                  opacity: bouquetOpacity,
                  transform: `translate3d(${bouquetGlideX.toFixed(1)}px, 0, 0) scale(${bouquetScale.toFixed(3)})`,
                }}
                className="relative z-10 flex h-full w-full flex-col items-center justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7BC8] rounded-3xl"
              >
                {/* Shared fixed bounding box: 25vh mobile (so CTA stays above fold at 390px), 67vh desktop */}
                <div
                  ref={floatRef}
                  className="flex h-[25vh] sm:h-[44vh] md:h-full w-full items-end justify-center will-change-transform"
                >
                  <div
                    className="flex h-full w-full items-end justify-center origin-bottom"
                    style={{ transform: 'scale(var(--bouquet-scale, 1))' }}
                  >
                    <BouquetPicture
                      bouquetId={bouquet.id}
                      alt={`${bouquet.chapterTitle} — ${bouquet.flowers.join(', ')}`}
                      sizes="(max-width: 767px) 78vw, (max-width: 1279px) 38vw, 540px"
                      priority={isFirst}
                      className="flex h-full w-full items-end justify-center"
                      imgClassName="max-h-full max-w-full w-auto object-contain object-bottom select-none"
                    />
                  </div>
                </div>

                {/* Small grounded contact shadow directly beneath wrap base */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none -mt-2 h-3 sm:h-4 w-[38%] max-w-[175px] rounded-full blur-sm transition-transform duration-300 ease-in-out"
                  style={{
                    background:
                      bouquet.palette.mode === 'dark'
                        ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.2) 60%, transparent 80%)'
                        : 'radial-gradient(ellipse at center, rgba(28,16,38,0.34) 0%, rgba(28,16,38,0.10) 60%, transparent 80%)',
                    transform: hoverHeld ? 'scale(1.06)' : 'scale(1)',
                  }}
                />
              </button>
            </div>

            {/* 4. Details Column: fixed width & consistent x position relative to bouquet box */}
            <div
              className="order-4 md:order-2 relative z-20 flex flex-col gap-2.5 rounded-2xl md:rounded-none border border-current/10 md:border-0 bg-white/5 md:bg-transparent p-4 md:p-0 md:w-[192px] lg:w-[224px] md:self-center"
              style={{
                opacity: textOpacity,
                transform: `translate3d(${textShiftX.toFixed(1)}px, 0, 0)`,
              }}
            >
              <div>
                <div className="flex items-center gap-2.5 mb-0.5">
                  <span
                    className="sketch-rule w-5"
                    style={{ color: 'var(--chapter-text)' }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-mono-label text-[10px]"
                    style={{ color: 'var(--chapter-text-muted)' }}
                  >
                    IN THE BOUQUET
                  </span>
                </div>
                <p
                  className="text-xs sm:text-sm leading-snug"
                  style={{ color: 'var(--chapter-text)' }}
                >
                  {bouquet.flowers.join(' · ')}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2.5 mb-0.5">
                  <span
                    className="sketch-rule w-5"
                    style={{ color: 'var(--chapter-text)' }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-mono-label text-[10px]"
                    style={{ color: 'var(--chapter-text-muted)' }}
                  >
                    WRAP &amp; RIBBON
                  </span>
                </div>
                <p
                  className="text-xs sm:text-sm leading-snug"
                  style={{ color: 'var(--chapter-text)' }}
                >
                  {bouquet.wrapAndRibbon}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2.5 mb-0.5">
                  <span
                    className="sketch-rule w-5"
                    style={{ color: 'var(--chapter-text)' }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-mono-label text-[10px]"
                    style={{ color: 'var(--chapter-text-muted)' }}
                  >
                    THE CARD READS
                  </span>
                </div>
                <p
                  className="font-display italic text-xs sm:text-base leading-snug text-balance"
                  style={{ color: 'var(--chapter-text)' }}
                >
                  {bouquet.cardReads}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
