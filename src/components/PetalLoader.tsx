'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from '@/data/content';
import manifest from '@/data/image-manifest.json';
import { DURATION, EASING, easeInOut } from '@/lib/motion';
import { detectQualityTier } from '@/lib/qualityTier';
import { useSceneStore } from '@/store/useSceneStore';

const RING_R = 62;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_R;
const WORDMARK_LETTERS = SITE_CONFIG.brand.name.split('');
const MIN_INTRO_MS = 2600;
const FAILSAFE_OPEN_MS = 6000;

const CSS_PETALS = [
  { left: '14%', top: '62%', x: '16px', rot: '28deg', dur: '5.2s', delay: '0s', size: 14, color: '#9A7BC8' },
  { left: '84%', top: '58%', x: '-14px', rot: '-24deg', dur: '4.6s', delay: '0.6s', size: 12, color: '#B491DA' },
  { left: '26%', top: '28%', x: '10px', rot: '38deg', dur: '5.6s', delay: '1.1s', size: 10, color: '#C7ADE6' },
  { left: '76%', top: '24%', x: '-18px', rot: '-32deg', dur: '4.9s', delay: '0.3s', size: 15, color: '#8F6DC2' },
  { left: '52%', top: '76%', x: '8px', rot: '18deg', dur: '5.4s', delay: '1.5s', size: 11, color: '#A989D4' },
] as const;

interface PetalLoaderProps {
  onOpenProgress?: (easedProgress: number, linearProgress: number) => void;
  onOpenComplete?: () => void;
}

/**
 * Fully automatic opening splash on Everbloom lavender (#E7D7F1).
 * Preloads fonts, first two bouquet images, and petal sprites while filling
 * the SVG progress ring, then opens automatically at >=2.6s (6s failsafe).
 */
export function PetalLoader({ onOpenProgress, onOpenComplete }: PetalLoaderProps) {
  const loaderDone = useSceneStore((s) => s.loaderDone);
  const setLoaderOpening = useSceneStore((s) => s.setLoaderOpening);
  const setLoaderDone = useSceneStore((s) => s.setLoaderDone);

  const rootRef = useRef<HTMLDivElement>(null);
  const openingRef = useRef(false);
  const bouquetsReadyRef = useRef(false);
  const minReachedRef = useRef(false);
  const allReadyRef = useRef(false);

  const [progress, setProgress] = useState(0);
  const [ringDrawn, setRingDrawn] = useState(false);
  const [petalCount, setPetalCount] = useState(5);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setPetalCount(detectQualityTier().loaderPetals);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const triggerOpen = useCallback(() => {
    if (openingRef.current || loaderDone) return;
    if (document.hidden) return;
    openingRef.current = true;
    setLoaderOpening(true);

    const root = rootRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? DURATION.loaderReducedMs : DURATION.loaderOpenMs;
    const startTime = performance.now();

    if (root) {
      root.style.willChange = reduced ? 'opacity' : 'transform';
    }

    const tick = (now: number) => {
      const linear = Math.min(1, (now - startTime) / duration);
      const eased = easeInOut(linear);

      if (root) {
        if (reduced) {
          root.style.opacity = (1 - eased).toFixed(3);
        } else {
          root.style.transform = `translate3d(0, ${(-eased * 100).toFixed(3)}dvh, 0)`;
        }
      }

      onOpenProgress?.(eased, linear);

      if (linear < 1) {
        requestAnimationFrame(tick);
      } else {
        if (root) {
          root.style.willChange = 'auto';
          root.style.transform = '';
        }
        onOpenComplete?.();
        setLoaderDone(true);
      }
    };

    requestAnimationFrame(tick);
  }, [loaderDone, onOpenComplete, onOpenProgress, setLoaderDone, setLoaderOpening]);

  // Real preload + minimum 2.6s + 6s failsafe
  useEffect(() => {
    if (loaderDone) return;
    let cancelled = false;
    let completed = 0;
    let bouquetsLoaded = 0;
    const total = 4; // 1 fonts + 2 bouquets + 1 sprite warm

    const maybeAutoOpen = () => {
      if (cancelled || openingRef.current) return;
      if (allReadyRef.current && minReachedRef.current && !document.hidden) {
        triggerOpen();
      }
    };

    const bump = () => {
      if (cancelled) return;
      completed += 1;
      const ratio = Math.min(1, completed / total);
      setProgress(ratio);
      if (completed >= total) {
        allReadyRef.current = true;
        maybeAutoOpen();
      }
    };

    const drawTimer = window.setTimeout(() => {
      if (!cancelled) setRingDrawn(true);
    }, 60);

    const minTimer = window.setTimeout(() => {
      if (cancelled) return;
      minReachedRef.current = true;
      maybeAutoOpen();
    }, MIN_INTRO_MS);

    const failsafeTimer = window.setTimeout(() => {
      if (cancelled || openingRef.current) return;
      allReadyRef.current = true;
      minReachedRef.current = true;
      if (!document.hidden) triggerOpen();
    }, FAILSAFE_OPEN_MS);

    // 1. Web fonts
    if (document.fonts?.ready) {
      document.fonts.ready.then(bump).catch(bump);
    } else {
      bump();
    }

    // 2. First bouquet image immediately; second bouquet after first paint
    const loadBouquet = (id: string, onDone: () => void) => {
      const entry = manifest[id as keyof typeof manifest];
      if (!entry) {
        onDone();
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = onDone;
      img.onerror = onDone;
      img.src = window.innerWidth < 768 ? entry.webp['480'] : entry.webp['768'];
    };

    loadBouquet('bouquet-01', () => {
      bouquetsLoaded += 1;
      bump();
    });

    const b2Timer = window.setTimeout(() => {
      loadBouquet('bouquet-02', () => {
        bouquetsLoaded += 1;
        if (bouquetsLoaded >= 2) bouquetsReadyRef.current = true;
        bump();
      });
    }, 120);

    // 3. Yield one micro-frame for petal sprite readiness
    const spriteTimer = window.setTimeout(bump, 220);

    // If tab was hidden when ready, open as soon as tab becomes visible again
    const onVisibility = () => {
      if (!document.hidden) maybeAutoOpen();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Optional skip: wheel/tap/key after min time and first two bouquet images ready
    const trySkip = () => {
      if (minReachedRef.current && bouquetsReadyRef.current) {
        triggerOpen();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') trySkip();
    };

    window.addEventListener('wheel', trySkip, { passive: true });
    window.addEventListener('touchstart', trySkip, { passive: true });
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      window.clearTimeout(drawTimer);
      window.clearTimeout(minTimer);
      window.clearTimeout(failsafeTimer);
      window.clearTimeout(spriteTimer);
      window.clearTimeout(b2Timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('wheel', trySkip);
      window.removeEventListener('touchstart', trySkip);
      window.removeEventListener('keydown', onKey);
    };
  }, [loaderDone, triggerOpen]);

  if (loaderDone) return null;

  const activeRatio = ringDrawn ? Math.max(0.12, progress) : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - activeRatio);

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label="Loading Everbloom by Meena"
      className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col items-center justify-center bg-[#E7D7F1] px-5 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-[#5B2A86] select-none"
    >
      {/* Adaptive CSS-only upward drifting petals (5 high / 3 med / 0 low) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {CSS_PETALS.slice(0, petalCount).map((p, i) => (
          <span
            key={i}
            className="loader-petal absolute rounded-[60%_40%_55%_45%/55%_60%_40%_45%]"
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${Math.round(p.size * 1.4)}px`,
                backgroundColor: p.color,
                '--petal-drift-x': p.x,
                '--petal-rot': p.rot,
                '--petal-dur': p.dur,
                '--petal-delay': p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Stamp logo + SVG progress ring (88-104px mobile) */}
        <div className="relative mb-5 flex h-[112px] w-[112px] sm:h-36 sm:w-36 items-center justify-center">
          <svg
            viewBox="0 0 140 140"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="70"
              cy="70"
              r={RING_R}
              fill="none"
              stroke="#5B2A86"
              strokeOpacity="0.22"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            <circle
              cx="70"
              cy="70"
              r={RING_R}
              fill="none"
              stroke="#5B2A86"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              style={{
                transition: `stroke-dashoffset 820ms ${EASING.out}`,
              }}
            />
          </svg>

          <div className="loader-stamp-in flex h-[88px] w-[88px] sm:h-28 sm:w-28 items-center justify-center rounded-full p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/stamp-icon.png"
              alt="Everbloom by Meena stamp"
              width={112}
              height={112}
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        {/* Wordmark: letter-by-letter mask rise (40ms stagger) */}
        <div className="flex flex-col items-center leading-none">
          <div className="brand-wordmark flex text-[clamp(2.2rem,11vw,3rem)] sm:text-[clamp(2.4rem,5.5vw,3.4rem)] text-[#5B2A86]">
            {WORDMARK_LETTERS.map((ch, idx) => (
              <span key={idx} className="inline-block overflow-hidden pb-1">
                <span
                  className="loader-letter-rise inline-block"
                  style={{ animationDelay: `${300 + idx * 40}ms` }}
                >
                  {ch}
                </span>
              </span>
            ))}
          </div>
          <span className="brand-wordmark-sig loader-signature-in -mt-1 text-[clamp(1.6rem,3.4vw,2.1rem)] text-[#5B2A86]/90">
            {SITE_CONFIG.brand.signature}
          </span>
        </div>

        {/* Tagline: fade + letter-spacing settle (0.2em -> 0.14em) */}
        <p className="font-ui-label loader-tagline-in mt-4 text-[#2A1140]">
          {SITE_CONFIG.loader.tagline}
        </p>
      </div>
    </div>
  );
}
