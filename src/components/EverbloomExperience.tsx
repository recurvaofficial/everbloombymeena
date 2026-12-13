'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { BOUQUETS } from '@/data/content';
import { buildWhatsAppLink } from '@/lib/order';
import { useSceneStore } from '@/store/useSceneStore';
import { RotatingCornerStamp } from './BrandMarks';
import { ChapterSection } from './ChapterSection';
import { CustomCursor } from './CustomCursor';
import { FinaleSection } from './FinaleSection';
import { OrderDrawer } from './OrderDrawer';
import { PetalLoader } from './PetalLoader';
import { TopNav } from './TopNav';
import { WebGLStage } from './WebGLStage';

const CHAPTER_COUNT = BOUQUETS.length; // 7 horizontal chapters (indices 0..6)

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function applyInterpolatedChapterVars(chapterFloat: number) {
  const root = document.documentElement;
  const clamped = Math.max(0, Math.min(CHAPTER_COUNT - 1, chapterFloat));
  const idxA = Math.floor(clamped);
  const idxB = Math.min(CHAPTER_COUNT - 1, idxA + 1);
  const t = easeInOut(Math.max(0, Math.min(1, clamped - idxA)));

  const pA = BOUQUETS[idxA].palette;
  const pB = BOUQUETS[idxB].palette;

  root.style.setProperty('--chapter-bg-from', mixHex(pA.bgFrom, pB.bgFrom, t));
  root.style.setProperty('--chapter-bg-to', mixHex(pA.bgTo, pB.bgTo, t));
  root.style.setProperty('--chapter-accent', mixHex(pA.accent, pB.accent, t));
  root.style.setProperty('--chapter-text', mixHex(pA.text, pB.text, t));
  root.style.setProperty('--chapter-purple-ink', mixHex(pA.purpleInk, pB.purpleInk, t));

  const dom = t < 0.5 ? pA : pB;
  root.style.setProperty('--chapter-glow', dom.radialGlow);
  root.style.setProperty('--chapter-text-muted', dom.textMuted);
}

export function EverbloomExperience() {
  const lenisRef = useRef<Lenis | null>(null);
  const horizontalRunwayRef = useRef<HTMLDivElement>(null);
  const horizontalTrackRef = useRef<HTMLDivElement>(null);
  const verticalSectionRef = useRef<HTMLDivElement>(null);
  const isHorizontalRef = useRef(true);

  // Lerp-smoothed state for silky scroll-driven horizontal pan
  const targetChapterRef = useRef(0);
  const smoothChapterRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const directionRef = useRef<1 | -1>(1);

  const scrollProgress = useSceneStore((s) => s.scrollProgress);
  const activeChapterIndex = useSceneStore((s) => s.activeChapterIndex);
  const chapterFloat = useSceneStore((s) => s.chapterFloat);
  const scrollDirection = useSceneStore((s) => s.scrollDirection);
  const verticalFade = useSceneStore((s) => s.verticalFade);
  const isHorizontalMode = useSceneStore((s) => s.isHorizontalMode);
  const setScrollMetrics = useSceneStore((s) => s.setScrollMetrics);
  const setCursorMode = useSceneStore((s) => s.setCursorMode);
  const openCustomOrder = useSceneStore((s) => s.openCustomOrder);

  // Mid-transition bridge ghost word (fills space intentionally outside petal corridor)
  const baseIdx = Math.max(0, Math.min(CHAPTER_COUNT - 1, Math.floor(chapterFloat)));
  const nextIdx = Math.min(CHAPTER_COUNT - 1, baseIdx + 1);
  const frac = chapterFloat - baseIdx;
  const incomingIdx = scrollDirection >= 0 ? nextIdx : baseIdx;
  const bridgeBell =
    isHorizontalMode && verticalFade < 0.25 && frac > 0.14 && frac < 0.86
      ? Math.sin(((frac - 0.14) / 0.72) * Math.PI)
      : 0;
  const bridgeGhostOpacity = Math.pow(Math.max(0, bridgeBell), 1.15) * 0.125;

  const getHorizontalSpanPx = useCallback(() => {
    if (!horizontalRunwayRef.current) return window.innerHeight * 5.2;
    return Math.max(1, horizontalRunwayRef.current.offsetHeight - window.innerHeight);
  }, []);

  const scrollToChapterIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(CHAPTER_COUNT - 1, idx));
      const isHoriz = window.innerWidth >= 768 && window.innerHeight >= 540;

      if (isHoriz) {
        const span = getHorizontalSpanPx();
        const targetY = (clamped / (CHAPTER_COUNT - 1)) * span;
        if (lenisRef.current) lenisRef.current.scrollTo(targetY);
        else window.scrollTo({ top: targetY, behavior: 'smooth' });
        return;
      }

      const el = document.querySelector<HTMLElement>(`#chapter-${BOUQUETS[clamped].number}`);
      if (el) {
        if (lenisRef.current) lenisRef.current.scrollTo(el);
        else el.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [getHorizontalSpanPx]
  );

  const handleNavigateTo = useCallback(
    (selector: string) => {
      if (selector === '#atelier' || selector === '#finale') {
        const el = document.querySelector<HTMLElement>(selector);
        if (el) {
          if (lenisRef.current) lenisRef.current.scrollTo(el);
          else el.scrollIntoView({ behavior: 'smooth' });
        }
        return;
      }
      const match = selector.match(/^#chapter-(\d{2})$/);
      if (match) {
        scrollToChapterIndex(parseInt(match[1], 10) - 1);
        return;
      }
      scrollToChapterIndex(0);
    },
    [scrollToChapterIndex]
  );

  useEffect(() => {
    applyInterpolatedChapterVars(0);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = new Lenis({
      duration: reducedMotion ? 0.01 : 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: !reducedMotion,
    });
    lenisRef.current = lenis;

    const computeTargets = () => {
      const isHoriz = window.innerWidth >= 768 && window.innerHeight >= 540;
      isHorizontalRef.current = isHoriz;

      const y = window.scrollY;
      if (Math.abs(y - lastScrollYRef.current) > 0.5) {
        directionRef.current = y >= lastScrollYRef.current ? 1 : -1;
        lastScrollYRef.current = y;
      }

      const docMax = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const scrollProgress = Math.max(0, Math.min(1, y / docMax));

      let verticalFade = 0;

      if (isHoriz) {
        const span = getHorizontalSpanPx();
        const horizProgress = Math.max(0, Math.min(1, y / span));
        targetChapterRef.current = horizProgress * (CHAPTER_COUNT - 1);

        if (y > span) {
          verticalFade = Math.min(1, (y - span) / (window.innerHeight * 0.55));
        }
      } else {
        if (horizontalTrackRef.current) {
          horizontalTrackRef.current.style.transform = 'none';
        }
        const sections = Array.from(
          document.querySelectorAll<HTMLElement>('[data-chapter-index]')
        );
        let foundChapter = 0;
        const viewportMid = y + window.innerHeight * 0.45;
        for (let i = 0; i < sections.length; i++) {
          const el = sections[i];
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (viewportMid >= top && viewportMid <= top + height) {
            const local = (viewportMid - top) / Math.max(1, height);
            foundChapter = i + Math.max(0, Math.min(0.999, (local - 0.58) / 0.42));
            break;
          }
          if (i === sections.length - 1 && viewportMid > top + height) {
            foundChapter = sections.length - 1;
          }
        }
        targetChapterRef.current = foundChapter;
        if (verticalSectionRef.current) {
          const vTop = verticalSectionRef.current.offsetTop - window.innerHeight * 0.6;
          if (y > vTop) {
            verticalFade = Math.min(1, (y - vTop) / (window.innerHeight * 0.6));
          }
        }
      }

      return { scrollProgress, verticalFade, isHoriz };
    };

    // Smooth lerp ticker synced with GSAP so horizontal translation & chapter state lag smoothly
    let lastStoreTime = 0;
    const tick = (time: number) => {
      lenis.raf(time * 1000);

      const { scrollProgress, verticalFade, isHoriz } = computeTargets();
      const lerpRate = reducedMotion ? 1 : 0.14;
      const diff = targetChapterRef.current - smoothChapterRef.current;

      if (Math.abs(diff) < 0.0004) {
        smoothChapterRef.current = targetChapterRef.current;
      } else {
        smoothChapterRef.current += diff * lerpRate;
      }

      const chapterFloat = smoothChapterRef.current;

      if (isHoriz && horizontalTrackRef.current) {
        const tx = -chapterFloat * window.innerWidth;
        horizontalTrackRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
      }

      applyInterpolatedChapterVars(chapterFloat);

      const activeChapterIndex = Math.max(
        0,
        Math.min(CHAPTER_COUNT - 1, Math.round(chapterFloat))
      );

      // Clear SHAKE cursor state whenever leaving settled hold
      if (verticalFade > 0.1 || Math.abs(chapterFloat - activeChapterIndex) >= 0.12) {
        if (useSceneStore.getState().cursorMode === 'bouquet') {
          setCursorMode('default');
        }
      }

      // Throttle React store updates cleanly when nearly idle
      if (Math.abs(diff) > 0.0005 || time - lastStoreTime > 0.04) {
        lastStoreTime = time;
        setScrollMetrics({
          scrollProgress,
          chapterFloat,
          activeChapterIndex,
          verticalFade,
          scrollDirection: directionRef.current,
          scrollVelocity: lenis.velocity || 0,
          isHorizontalMode: isHoriz,
        });
      }
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Map horizontal two-finger trackpad swipes into the horizontal runway
    const onWheel = (e: WheelEvent) => {
      if (!isHorizontalRef.current) return;
      const span = getHorizontalSpanPx();
      if (window.scrollY <= span + 20 && Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) {
        window.scrollBy({ top: e.deltaX, behavior: 'auto' });
      }
    };

    // Keyboard navigation: ArrowLeft/Right primary, PageUp/Down secondary
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const isHoriz = isHorizontalRef.current;
      const span = getHorizontalSpanPx();
      const inVertical = isHoriz && window.scrollY > span + 40;
      const current = useSceneStore.getState().activeChapterIndex;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (!inVertical) {
          e.preventDefault();
          if (current < CHAPTER_COUNT - 1) {
            scrollToChapterIndex(current + 1);
          } else {
            handleNavigateTo('#atelier');
          }
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (inVertical) {
          scrollToChapterIndex(CHAPTER_COUNT - 1);
        } else {
          scrollToChapterIndex(current - 1);
        }
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [getHorizontalSpanPx, handleNavigateTo, scrollToChapterIndex, setCursorMode, setScrollMetrics]);

  const hideFloatingChrome = verticalFade > 0.45 || scrollProgress > 0.92;

  return (
    <div className="relative w-full">
      <PetalLoader />

      {/* Fixed Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-colors duration-200 ease-in-out"
        style={{
          background: `radial-gradient(circle at 52% 48%, var(--chapter-glow) 0%, transparent 56%), linear-gradient(155deg, var(--chapter-bg-from) 0%, var(--chapter-bg-to) 100%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2] film-grain opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[3] viewport-vignette"
      />

      {/* Lazy-loaded Fixed WebGL Ambient Petals + Transition Petals/Chenille Tendrils */}
      <WebGLStage />

      {/* Mid-transition centered incoming ghost word framing the petal corridor */}
      {bridgeGhostOpacity > 0.005 && (
        <div
          aria-hidden="true"
          className="ghost-word-sketch pointer-events-none fixed left-1/2 md:left-[60%] top-1/2 z-[4] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-center leading-none tracking-[-0.03em] [--ghost-fit-w:84vw] md:[--ghost-fit-w:34vw] lg:[--ghost-fit-w:38vw]"
          style={
            {
              '--ghost-chars': Math.max(4, (BOUQUETS[incomingIdx]?.ghostWord || 'Lily').length),
              fontSize:
                'clamp(2.8rem, min(calc(var(--ghost-fit-w) / (var(--ghost-chars) * 0.54)), 21vh), 12rem)',
              opacity: bridgeGhostOpacity.toFixed(3),
              color: 'var(--chapter-text)',
            } as React.CSSProperties
          }
        >
          {BOUQUETS[incomingIdx]?.ghostWord}
        </div>
      )}

      {/* Fixed Top Navigation */}
      <TopNav onNavigateTo={handleNavigateTo} />

      <main className="relative z-10">
        {/* Sticky Hybrid Horizontal Runway for the 7 Bouquet Chapters (>=768px & >=540px tall); vertical stack on phones & short landscape */}
        <div
          ref={horizontalRunwayRef}
          className="relative w-full md:h-[620vh]"
        >
          <div className="relative md:sticky md:top-0 md:h-[100svh] md:w-full md:overflow-hidden">
            <div
              ref={horizontalTrackRef}
              className="flex flex-col md:flex-row md:h-[100svh] md:w-max will-change-transform"
            >
              {BOUQUETS.map((bouquet, idx) => (
                <ChapterSection key={bouquet.id} bouquet={bouquet} isFirst={idx === 0} />
              ))}
            </div>
          </div>
        </div>

        {/* Last 2 Pages: Normal Vertical Scroll (Atelier + Seven Ways Lineup + Closing CTA + Footer) */}
        <div ref={verticalSectionRef}>
          <FinaleSection />
        </div>
      </main>

      {/* Dedicated 72px Bottom Row: WhatsApp (left), Floral Pager (center, below bouquet), Stamp (right) */}
      <nav
        aria-label="Chapter progress"
        className={`hidden md:flex fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 h-[52px] items-center gap-1 md:gap-1.5 px-4 max-w-[calc(100vw-280px)] transition-opacity duration-300 ease-in-out ${
          verticalFade > 0.25 ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{
          color:
            BOUQUETS[activeChapterIndex]?.palette.mode === 'dark'
              ? '#E7D7F1'
              : '#5B2A86',
        }}
      >
        {BOUQUETS.map((b, idx) => {
          const isActive = activeChapterIndex === idx && verticalFade <= 0.25;
          const isPassed = idx <= activeChapterIndex && verticalFade <= 0.25;
          return (
            <React.Fragment key={b.id}>
              <button
                type="button"
                onClick={() => scrollToChapterIndex(idx)}
                onMouseEnter={() => setCursorMode('interactive')}
                onMouseLeave={() => setCursorMode('default')}
                aria-label={`Go to Chapter ${b.number}: ${b.chapterTitle}`}
                aria-current={isActive ? 'step' : undefined}
                className="group relative flex flex-col items-center p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7BC8] rounded-full transition-transform duration-200 ease-in-out active:scale-95"
              >
                {/* Tiny hand-drawn 5-petal doodle flower that blooms open when passed/active */}
                <svg
                  viewBox="0 0 28 28"
                  fill="none"
                  className={`transition-[transform,width,height] duration-300 ease-in-out ${
                    isActive ? 'h-6 w-6 scale-110 -rotate-6' : 'h-4 w-4 scale-95'
                  }`}
                >
                  {isPassed ? (
                    <>
                      <path
                        d="M14 4.5 C16.8 2, 21 4.8, 19.5 8.8 C24 9.5, 24 14.8, 19.8 15.6 C21.2 20, 16.5 22.8, 14 19 C11.5 22.8, 6.8 20, 8.2 15.6 C4 14.8, 4 9.5, 8.5 8.8 C7 4.8, 11.2 2, 14 4.5 Z"
                        fill={isActive ? '#D5B8E4' : 'currentColor'}
                        fillOpacity={isActive ? 0.92 : 0.28}
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="14"
                        cy="12.5"
                        r="1.9"
                        fill="currentColor"
                      />
                    </>
                  ) : (
                    /* Delicate unbloomed bud outline for upcoming chapters */
                    <path
                      d="M14 6 C17.5 9.5, 17.5 16.5, 14 20 C10.5 16.5, 10.5 9.5, 14 6 Z"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>

                <span
                  className={`font-script tabular-nums text-[13px] leading-none transition-[transform,opacity] duration-200 ease-in-out ${
                    isActive
                      ? 'opacity-100 translate-y-0 font-bold'
                      : 'opacity-0 -translate-y-1 group-hover:opacity-75 group-hover:translate-y-0'
                  }`}
                >
                  {b.number}
                </span>
              </button>

              {/* Thin hand-sketched stem thread between flowers */}
              {idx < BOUQUETS.length - 1 && (
                <svg
                  viewBox="0 0 18 8"
                  fill="none"
                  aria-hidden="true"
                  className="w-3.5 h-2 -mt-3 opacity-50"
                >
                  <path
                    d="M1 4.5 Q 9 2.2, 17 4.5"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeDasharray={idx < activeChapterIndex ? undefined : '2.5 2.5'}
                  />
                </svg>
              )}
            </React.Fragment>
          );
        })}

        {/* Hand-sketched stem link to all 7 bouquets finale */}
        <svg viewBox="0 0 18 8" fill="none" aria-hidden="true" className="w-3.5 h-2 -mt-3 opacity-45">
          <path d="M1 4.5 Q 9 6, 17 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <button
          type="button"
          onClick={() => handleNavigateTo('#finale')}
          onMouseEnter={() => setCursorMode('interactive')}
          onMouseLeave={() => setCursorMode('default')}
          aria-label="Scroll down to all seven bouquets"
          className="group -mt-3 inline-flex items-center gap-1 px-1.5 py-0.5 font-script text-base leading-none opacity-80 hover:opacity-100 transition-opacity duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A7BC8] rounded-md"
        >
          <span>all 7</span>
          <span aria-hidden="true" className="text-xs transition-transform duration-200 ease-in-out group-hover:translate-y-0.5">
            ↓
          </span>
        </button>
      </nav>

      {/* Persistent Floating WhatsApp Button (Bottom-Left inside 72px bottom row) */}
      <div
        className={`fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-4 sm:left-6 z-30 transition-opacity duration-300 ease-in-out ${
          hideFloatingChrome ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <a
          href={buildWhatsAppLink()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Order or chat on WhatsApp (+92 321 4258890)"
          className="group inline-flex items-center gap-2 rounded-full bg-[#5B2A86] px-3.5 py-2 sm:px-4 sm:py-2.5 text-[#F7F0FC] border border-[#D5B8E4]/35 transition-[background-color,transform] duration-200 ease-in-out hover:bg-[#4A2070] active:scale-[0.98]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-4 w-4 text-[#E7D7F1]"
            aria-hidden="true"
          >
            <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5L2 22l5.156-1.344c1.469.797 3.125 1.219 4.875 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.031-.328-1.766-.641-3.109-1.344-5.141-4.484-5.297-4.688-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406 0 .578.016.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.531-.156.188-.328.406-.469.547-.156.156-.313.328-.141.625.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.313 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.703.813 1.984.953.281.141.469.219.547.344.078.125.078.734-.172 1.438z" />
          </svg>
          <span className="font-mono-label text-[10px] sm:text-[11px]">
            WHATSAPP
          </span>
        </a>
      </div>

      {/* Persistent Rotating Scalloped Stamp (Bottom-Right inside 72px bottom row) */}
      <div className="fixed bottom-[max(8px,env(safe-area-inset-bottom))] right-3 sm:right-5 z-30">
        <RotatingCornerStamp
          scrollProgress={scrollProgress}
          onClick={openCustomOrder}
        />
      </div>

      {/* Desktop Custom Cursor with hold-gated "SHAKE" label */}
      <CustomCursor />

      {/* WhatsApp Order Drawer */}
      <OrderDrawer />
    </div>
  );
}
