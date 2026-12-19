'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { BOUQUETS, SITE_CONFIG } from '@/data/content';
import { FallingPetalsController, PETAL_CONFIG } from '@/lib/fallingPetals';
import {
  DURATION,
  EASING,
  easeInOut,
  easeOut,
  lerpOklab,
  parseToOklab,
} from '@/lib/motion';
import { useSceneStore } from '@/store/useSceneStore';
import { RotatingCornerStamp } from './BrandMarks';
import { ChapterSection } from './ChapterSection';
import { CustomCursor } from './CustomCursor';
import { FinaleSection } from './FinaleSection';
import { PetalLoader } from './PetalLoader';
import { TopNav } from './TopNav';

// Code-split OrderDrawer & lower sections so initial JS stays lean
const OrderDrawer = dynamic(() => import('./OrderDrawer'), {
  ssr: false,
  loading: () => null,
});

const CHAPTER_COUNT = BOUQUETS.length;

const GLIDE_CONFIG = {
  durationMs: DURATION.pageGlideMs,
  reducedDurationMs: DURATION.pageReducedMs,
  lockBufferMs: 150,
  wheelThresholdPx: 40,
  wheelIdleResetMs: 140,
  textOutEnd: 0.4, // Outgoing text fades out + moves up 12px in first 40%
  textInStart: 0.5, // Incoming text rises from 12px below in last 50%
  textStaggerMs: DURATION.textStaggerMs,
  textOffsetPx: 12,
  bouquetLagRatio: 0.15, // ~15% slower than track
  ghostLagRatio: 0.5, // ~50% of bouquet parallax speed
} as const;

const CURSOR_LIGHT_FG = parseToOklab('#4B1F7A');
const CURSOR_DARK_FG = parseToOklab('#E8D8F2');

// Pre-parsed OKLab palettes (no grey wash between light and dark pages)
const PARSED_PALETTES = BOUQUETS.map((b) => ({
  bgFrom: parseToOklab(b.palette.bgFrom),
  bgTo: parseToOklab(b.palette.bgTo),
  glow: parseToOklab(b.palette.radialGlow),
  text: parseToOklab(b.palette.text),
  textMuted: parseToOklab(b.palette.textMuted),
  accent: parseToOklab(b.palette.accent),
  purpleInk: parseToOklab(b.palette.purpleInk),
  cursorColor: b.palette.mode === 'dark' ? CURSOR_DARK_FG : CURSOR_LIGHT_FG,
  cursorOutline: b.palette.mode === 'dark' ? CURSOR_LIGHT_FG : CURSOR_DARK_FG,
}));

export function EverbloomExperience() {
  const backdropRef = useRef<HTMLDivElement>(null);
  const desktopStageRef = useRef<HTMLDivElement>(null);
  const desktopTrackRef = useRef<HTMLDivElement>(null);
  const petalCanvasRef = useRef<HTMLCanvasElement>(null);
  const mobileWrapRef = useRef<HTMLDivElement>(null);
  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const verticalSectionRef = useRef<HTMLDivElement>(null);
  const fixedUiRef = useRef<HTMLDivElement>(null);
  const fixedIgRef = useRef<HTMLDivElement>(null);
  const fixedStampRef = useRef<HTMLDivElement>(null);

  const currentIdxRef = useRef(0);
  const inVerticalRef = useRef(false);
  const glidingRef = useRef(false);
  const lockUntilRef = useRef(0);
  const wheelAccRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);
  const startGlideRef = useRef<((targetIdx: number, instant?: boolean) => void) | null>(null);
  const petalCtrlRef = useRef<FallingPetalsController | null>(null);
  const heroNodesRef = useRef<{
    bouquet: HTMLElement | null;
    lines: Array<{ el: HTMLElement; order: number }>;
  }>({ bouquet: null, lines: [] });

  const loaderDone = useSceneStore((s) => s.loaderDone);
  const activeChapterIndex = useSceneStore((s) => s.activeChapterIndex);
  const inVerticalSection = useSceneStore((s) => s.inVerticalSection);
  const orderTarget = useSceneStore((s) => s.orderTarget);
  const setActiveChapterIndex = useSceneStore((s) => s.setActiveChapterIndex);
  const setInVerticalSection = useSceneStore((s) => s.setInVerticalSection);
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);
  const openCustomOrder = useSceneStore((s) => s.openCustomOrder);

  // Connected-sheet open progress driven by PetalLoader (1400ms, cubic-bezier(0.76,0,0.24,1))
  // Animates the first-screen stage separately so fixed UI ancestors never have a transform.
  const handleLoaderOpenProgress = useCallback((eased: number, linear: number) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.innerWidth >= 1024;
    const heroLayer = isDesktop ? desktopStageRef.current : mobileWrapRef.current;

    if (heroLayer) {
      if (reduced) {
        heroLayer.style.opacity = eased.toFixed(3);
      } else {
        heroLayer.style.willChange = 'transform';
        heroLayer.style.transform = `translate3d(0, ${((1 - eased) * 100).toFixed(3)}dvh, 0)`;
      }
    }

    // Hero bouquet rises with a 12% lag
    const heroBouq = heroNodesRef.current.bouquet;
    if (heroBouq && !reduced) {
      const lagVh = (1 - eased) * 12;
      heroBouq.style.transform = `translate3d(0, ${lagVh.toFixed(2)}dvh, 0) scale(${(0.96 + 0.04 * eased).toFixed(3)})`;
    }

    // Headline lines stagger in at 55-100% of the movement (70ms apart)
    const lines = heroNodesRef.current.lines;
    const dur = reduced ? DURATION.loaderReducedMs : DURATION.loaderOpenMs;
    const elapsed = linear * dur;
    const baseMs = dur * 0.55;
    const spanMs = Math.max(120, dur - baseMs - DURATION.textStaggerMs * 4);
    lines.forEach(({ el, order }) => {
      if (reduced) {
        el.style.opacity = eased.toFixed(3);
        return;
      }
      const lt = Math.max(
        0,
        Math.min(1, (elapsed - (baseMs + order * DURATION.textStaggerMs)) / spanMs)
      );
      const le = easeOut(lt);
      el.style.opacity = le.toFixed(3);
      el.style.transform = `translate3d(0, ${((1 - le) * 12).toFixed(1)}px, 0)`;
    });

    // Nav, Instagram button, and stamp fade in at 80%
    const uiOpacity = reduced
      ? eased
      : Math.max(0, Math.min(1, (linear - 0.8) / 0.2));
    const uiVal = uiOpacity.toFixed(3);
    if (fixedUiRef.current) fixedUiRef.current.style.opacity = uiVal;
    if (fixedIgRef.current) fixedIgRef.current.style.opacity = uiVal;
    if (fixedStampRef.current) fixedStampRef.current.style.opacity = uiVal;
  }, []);

  const handleLoaderOpenComplete = useCallback(() => {
    // Clear every transform after open so fixed UI and showcase behave normally
    if (desktopStageRef.current) {
      desktopStageRef.current.style.transform = '';
      desktopStageRef.current.style.opacity = '';
      desktopStageRef.current.style.willChange = 'auto';
    }
    if (mobileWrapRef.current) {
      mobileWrapRef.current.style.transform = '';
      mobileWrapRef.current.style.opacity = '';
      mobileWrapRef.current.style.willChange = 'auto';
    }
    if (heroNodesRef.current.bouquet) {
      heroNodesRef.current.bouquet.style.transform = 'translate3d(0, 0, 0) scale(1)';
    }
    heroNodesRef.current.lines.forEach(({ el }) => {
      el.style.opacity = '1';
      el.style.transform = 'translate3d(0, 0, 0)';
    });
    if (fixedUiRef.current) fixedUiRef.current.style.opacity = '1';
    if (fixedIgRef.current) fixedIgRef.current.style.opacity = '1';
    if (fixedStampRef.current) fixedStampRef.current.style.opacity = '1';

    // Set Chapter 01 cursor polarity (dark green bg -> lavender cursor)
    const p0 = PARSED_PALETTES[0];
    document.documentElement.style.setProperty('--cursor-color', lerpOklab(p0.cursorColor, p0.cursorColor, 0));
    document.documentElement.style.setProperty('--cursor-outline', lerpOklab(p0.cursorOutline, p0.cursorOutline, 0));

    // Start/ensure falling petals are running smoothly after open sequence finishes
    petalCtrlRef.current?.resume();
  }, []);

  const goToChapter = useCallback((idx: number, instant = false) => {
    const clamped = Math.max(0, Math.min(CHAPTER_COUNT - 1, idx));
    if (window.innerWidth >= 1024) {
      if (window.scrollY > 10) {
        window.scrollTo({ top: 0, behavior: instant ? 'auto' : 'smooth' });
      }
      startGlideRef.current?.(clamped, instant);
      return;
    }

    const mobileTrack = mobileTrackRef.current;
    if (mobileTrack) {
      mobileTrack.scrollTo({
        left: clamped * mobileTrack.clientWidth,
        behavior: instant ? 'auto' : 'smooth',
      });
      if (window.scrollY > window.innerHeight * 0.4) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, []);

  const handleNavigateTo = useCallback(
    (selector: string) => {
      if (selector === '#atelier' || selector === '#finale') {
        const el = document.querySelector<HTMLElement>(selector);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const match = selector.match(/^#chapter-(\d{2})$/);
      if (match) {
        goToChapter(parseInt(match[1], 10) - 1);
        return;
      }
      goToChapter(0);
    },
    [goToChapter]
  );

  // Lock document scroll while loader is still on screen
  useEffect(() => {
    if (loaderDone) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [loaderDone]);

  useEffect(() => {
    const stage = desktopStageRef.current;
    const track = desktopTrackRef.current;
    const canvas = petalCanvasRef.current;
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const petalCtrl = canvas
      ? new FallingPetalsController(
          canvas,
          BOUQUETS.map((b) => b.palette.particleColors),
          reducedMotion
        )
      : null;
    petalCtrlRef.current = petalCtrl;

    // Cache DOM refs once (zero querySelector inside rAF)
    const mediaNodes = track
      ? Array.from(track.querySelectorAll<HTMLElement>('[data-media-slide]')).map((el) => ({
          bouquet: el.querySelector<HTMLElement>('[data-media-bouquet]'),
          ghost: el.querySelector<HTMLElement>('[data-media-ghost]'),
        }))
      : [];

    const textNodes = stage
      ? Array.from(stage.querySelectorAll<HTMLElement>('[data-text-slide]')).map((el) => ({
          root: el,
          lines: Array.from(el.querySelectorAll<HTMLElement>('[data-text-line]')).map((line) => ({
            el: line,
            order: parseInt(line.getAttribute('data-text-line') || '0', 10),
          })),
        }))
      : [];

    // Save hero node references for the loader open stagger
    heroNodesRef.current = {
      bouquet: mediaNodes[0]?.bouquet || null,
      lines: textNodes[0]?.lines || [],
    };

    const applyBackdropVars = (fromIdx: number, toIdx: number, t: number) => {
      const a = PARSED_PALETTES[fromIdx];
      const b = PARSED_PALETTES[toIdx];
      const bgFrom = lerpOklab(a.bgFrom, b.bgFrom, t);
      const bgTo = lerpOklab(a.bgTo, b.bgTo, t);
      const glow = lerpOklab(a.glow, b.glow, t);
      const text = lerpOklab(a.text, b.text, t);
      const textMuted = lerpOklab(a.textMuted, b.textMuted, t);
      const accent = lerpOklab(a.accent, b.accent, t);
      const purpleInk = lerpOklab(a.purpleInk, b.purpleInk, t);

      if (backdropRef.current) {
        backdropRef.current.style.background = `radial-gradient(circle at 60% 48%, ${glow} 0%, transparent 56%), linear-gradient(155deg, ${bgFrom} 0%, ${bgTo} 100%)`;
      }
      if (stage) {
        stage.style.background = 'transparent';
      }
      root.style.setProperty('--chapter-bg-from', bgFrom);
      root.style.setProperty('--chapter-bg-to', bgTo);
      root.style.setProperty('--chapter-glow', glow);
      root.style.setProperty('--chapter-text', text);
      root.style.setProperty('--chapter-text-muted', textMuted);
      root.style.setProperty('--chapter-accent', accent);
      root.style.setProperty('--chapter-purple-ink', purpleInk);
      if (useSceneStore.getState().loaderDone) {
        root.style.setProperty('--cursor-color', lerpOklab(a.cursorColor, b.cursorColor, t));
        root.style.setProperty('--cursor-outline', lerpOklab(a.cursorOutline, b.cursorOutline, t));
      }
    };

    const setSettledState = (idx: number) => {
      const vw = window.innerWidth || 1;
      if (track) {
        track.style.transform = `translate3d(${(-idx * vw).toFixed(1)}px, 0, 0)`;
      }
      mediaNodes.forEach((m, i) => {
        if (m.bouquet) {
          m.bouquet.style.transform = `translate3d(0, 0, 0) scale(${i === idx ? 1 : 0.96})`;
          m.bouquet.style.willChange = 'auto';
        }
        if (m.ghost) {
          m.ghost.style.transform = 'translate3d(-50%, -50%, 0)';
          m.ghost.style.willChange = 'auto';
        }
      });
      textNodes.forEach((t, i) => {
        const show = i === idx;
        t.root.style.visibility = show ? 'visible' : 'hidden';
        t.lines.forEach(({ el }) => {
          el.style.opacity = show ? '1' : '0';
          el.style.transform = 'translate3d(0, 0, 0)';
          el.style.willChange = 'auto';
        });
      });
      applyBackdropVars(idx, idx, 0);
      petalCtrl?.setPaletteBlend(idx, idx, 0, 1);
    };

    let glideRaf = 0;

    const startGlide = (targetIdx: number, instant = false) => {
      const fromIdx = currentIdxRef.current;
      const toIdx = Math.max(0, Math.min(CHAPTER_COUNT - 1, targetIdx));
      if (toIdx === fromIdx && !instant) return;

      if (instant) {
        cancelAnimationFrame(glideRaf);
        glidingRef.current = false;
        currentIdxRef.current = toIdx;
        setActiveChapterIndex(toIdx);
        setSettledState(toIdx);
        return;
      }

      const duration = reducedMotion
        ? GLIDE_CONFIG.reducedDurationMs
        : GLIDE_CONFIG.durationMs;

      cancelAnimationFrame(glideRaf);
      glidingRef.current = true;
      lockUntilRef.current = performance.now() + duration + GLIDE_CONFIG.lockBufferMs;

      const fromText = textNodes[fromIdx];
      const toText = textNodes[toIdx];
      const fromMedia = mediaNodes[fromIdx];
      const toMedia = mediaNodes[toIdx];
      if (fromText) {
        fromText.root.style.visibility = 'visible';
        fromText.lines.forEach(({ el }) => (el.style.willChange = 'transform, opacity'));
      }
      if (toText) {
        toText.root.style.visibility = 'visible';
        toText.lines.forEach(({ el }) => (el.style.willChange = 'transform, opacity'));
      }
      if (fromMedia?.bouquet) fromMedia.bouquet.style.willChange = 'transform';
      if (toMedia?.bouquet) toMedia.bouquet.style.willChange = 'transform';
      if (fromMedia?.ghost) fromMedia.ghost.style.willChange = 'transform';
      if (toMedia?.ghost) toMedia.ghost.style.willChange = 'transform';

      const startTime = performance.now();
      const vw = window.innerWidth || 1;
      const spanPx = (toIdx - fromIdx) * vw;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const linear = Math.min(1, elapsed / duration);
        const eased = easeInOut(linear);

        // 1. OKLab background & text variable crossfade over full 1500ms
        applyBackdropVars(fromIdx, toIdx, eased);

        // 2. Falling petals blend palette over glide & gently speed up ~1.5x
        const boost = 1 + (PETAL_CONFIG.glideSpeedBoost - 1) * Math.sin(linear * Math.PI);
        petalCtrl?.setPaletteBlend(fromIdx, toIdx, eased, boost);

        // 3. Track horizontal glide + bouquet parallax lag (15%) + ghost word (50% of bouquet)
        if (!reducedMotion && track) {
          const trackX = -(fromIdx * vw + spanPx * eased);
          track.style.transform = `translate3d(${trackX.toFixed(1)}px, 0, 0)`;

          const bouqLag = spanPx * GLIDE_CONFIG.bouquetLagRatio * Math.sin(linear * Math.PI);
          const ghostLag = bouqLag * GLIDE_CONFIG.ghostLagRatio;

          if (fromMedia?.bouquet) {
            const s = 1 - 0.04 * eased;
            fromMedia.bouquet.style.transform = `translate3d(${bouqLag.toFixed(1)}px, 0, 0) scale(${s.toFixed(3)})`;
          }
          if (toMedia?.bouquet) {
            const s = 0.96 + 0.04 * eased;
            toMedia.bouquet.style.transform = `translate3d(${bouqLag.toFixed(1)}px, 0, 0) scale(${s.toFixed(3)})`;
          }
          if (fromMedia?.ghost) {
            fromMedia.ghost.style.transform = `translate3d(calc(-50% + ${ghostLag.toFixed(1)}px), -50%, 0)`;
          }
          if (toMedia?.ghost) {
            toMedia.ghost.style.transform = `translate3d(calc(-50% + ${ghostLag.toFixed(1)}px), -50%, 0)`;
          }
        }

        // 4. Outgoing text: fade out & move up 12px in first 40%
        if (fromText) {
          const outT = reducedMotion ? eased : Math.min(1, linear / GLIDE_CONFIG.textOutEnd);
          const outEase = easeOut(outT);
          const outOpacity = 1 - outEase;
          const outY = reducedMotion ? 0 : -GLIDE_CONFIG.textOffsetPx * outEase;
          fromText.lines.forEach(({ el }) => {
            el.style.opacity = outOpacity.toFixed(3);
            el.style.transform = `translate3d(0, ${outY.toFixed(1)}px, 0)`;
          });
        }

        // 5. Incoming text: fade in & rise from 12px below in last 50%, 70ms stagger
        if (toText) {
          const inBaseMs = duration * GLIDE_CONFIG.textInStart;
          const inSpanMs = Math.max(120, duration - inBaseMs - GLIDE_CONFIG.textStaggerMs * 4);
          toText.lines.forEach(({ el, order }) => {
            const lineT = reducedMotion
              ? eased
              : Math.max(
                  0,
                  Math.min(1, (elapsed - (inBaseMs + order * GLIDE_CONFIG.textStaggerMs)) / inSpanMs)
                );
            const lineEase = easeOut(lineT);
            const inY = reducedMotion ? 0 : GLIDE_CONFIG.textOffsetPx * (1 - lineEase);
            el.style.opacity = lineEase.toFixed(3);
            el.style.transform = `translate3d(0, ${inY.toFixed(1)}px, 0)`;
          });
        }

        if (linear < 1) {
          glideRaf = requestAnimationFrame(step);
        } else {
          glidingRef.current = false;
          currentIdxRef.current = toIdx;
          setActiveChapterIndex(toIdx);
          setSettledState(toIdx);
        }
      };

      glideRaf = requestAnimationFrame(step);
    };

    startGlideRef.current = startGlide;

    // Desktop wheel / trackpad gesture lock (one gesture = one page, 40px threshold)
    const onWheel = (e: WheelEvent) => {
      if (!useSceneStore.getState().loaderDone) return;
      if (window.innerWidth < 1024) return;
      if (useSceneStore.getState().orderTarget) return;
      if (window.scrollY > 10) return;

      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta === 0) return;

      const now = performance.now();
      if (now < lockUntilRef.current || glidingRef.current) {
        e.preventDefault();
        return;
      }

      const current = currentIdxRef.current;
      if (delta > 0 && current === CHAPTER_COUNT - 1) {
        wheelAccRef.current = 0;
        return;
      }
      if (delta < 0 && current === 0) {
        wheelAccRef.current = 0;
        return;
      }

      e.preventDefault();

      if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccRef.current = 0;
      }, GLIDE_CONFIG.wheelIdleResetMs);

      wheelAccRef.current += delta;
      if (Math.abs(wheelAccRef.current) >= GLIDE_CONFIG.wheelThresholdPx) {
        const dir = wheelAccRef.current > 0 ? 1 : -1;
        wheelAccRef.current = 0;
        if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
        startGlide(current + dir);
      }
    };

    const onScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight || 1;
      const enteringVertical =
        window.innerWidth >= 1024
          ? y > vh * 0.45
          : Boolean(verticalSectionRef.current && y + vh * 0.5 >= verticalSectionRef.current.offsetTop);

      if (enteringVertical !== inVerticalRef.current) {
        inVerticalRef.current = enteringVertical;
        setInVerticalSection(enteringVertical);
        if (enteringVertical) {
          root.style.setProperty('--cursor-color', '#4B1F7A');
          root.style.setProperty('--cursor-outline', '#E8D8F2');
        } else {
          const p = PARSED_PALETTES[currentIdxRef.current];
          root.style.setProperty('--cursor-color', lerpOklab(p.cursorColor, p.cursorColor, 0));
          root.style.setProperty('--cursor-outline', lerpOklab(p.cursorOutline, p.cursorOutline, 0));
        }
      }
    };

    const mobileTrack = mobileTrackRef.current;
    const onMobileScroll = () => {
      if (!mobileTrack || window.innerWidth >= 1024) return;
      const w = mobileTrack.clientWidth || 1;
      const raw = mobileTrack.scrollLeft / w;
      const fromIdx = Math.max(0, Math.min(CHAPTER_COUNT - 1, Math.floor(raw)));
      const toIdx = Math.max(0, Math.min(CHAPTER_COUNT - 1, Math.ceil(raw)));
      const t = raw - fromIdx;
      petalCtrl?.setPaletteBlend(fromIdx, toIdx, t, 1 + 0.4 * Math.sin(t * Math.PI));

      const rounded = Math.max(0, Math.min(CHAPTER_COUNT - 1, Math.round(raw)));
      if (rounded !== currentIdxRef.current) {
        currentIdxRef.current = rounded;
        setActiveChapterIndex(rounded);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!useSceneStore.getState().loaderDone) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (useSceneStore.getState().orderTarget) return;

      const current = currentIdxRef.current;
      if (window.innerWidth >= 1024 && window.scrollY > 10) {
        if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && window.scrollY <= window.innerHeight + 80) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (current < CHAPTER_COUNT - 1) {
          goToChapter(current + 1);
        } else {
          handleNavigateTo('#atelier');
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (current > 0) {
          goToChapter(current - 1);
        }
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        petalCtrl?.stop();
      } else if (useSceneStore.getState().loaderDone) {
        petalCtrl?.resume();
      }
    };

    const onResume = () => {
      if (!document.hidden && useSceneStore.getState().loaderDone) {
        petalCtrl?.resume();
      }
    };

    const onResize = () => {
      petalCtrl?.resize(window.innerWidth, window.innerHeight);
      if (window.innerWidth >= 1024 && !glidingRef.current) {
        setSettledState(currentIdxRef.current);
      }
    };

    const onOrientationChange = () => {
      window.setTimeout(onResize, 120);
    };

    // Always keep the root-mounted canvas running while visible on screen
    const io = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((e) => e.isIntersecting);
        petalCtrl?.setVisible(isVisible);
      },
      { threshold: 0.01 }
    );
    if (canvas) io.observe(canvas);

    setSettledState(0);
    petalCtrl?.start();

    // Prepare initial hero & fixed UI states so connected-sheet open reveals them smoothly
    if (!useSceneStore.getState().loaderDone) {
      if (fixedUiRef.current) fixedUiRef.current.style.opacity = '0';
      if (fixedIgRef.current) fixedIgRef.current.style.opacity = '0';
      if (fixedStampRef.current) fixedStampRef.current.style.opacity = '0';
      heroNodesRef.current.lines.forEach(({ el }) => {
        el.style.opacity = '0';
      });
    }

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrientationChange, { passive: true });
    window.addEventListener('pageshow', onResume);
    window.addEventListener('focus', onResume);
    document.addEventListener('visibilitychange', onVisibility);
    if (mobileTrack) {
      mobileTrack.addEventListener('scroll', onMobileScroll, { passive: true });
    }

    return () => {
      cancelAnimationFrame(glideRaf);
      if (wheelResetTimerRef.current) window.clearTimeout(wheelResetTimerRef.current);
      io.disconnect();
      petalCtrl?.destroy();
      petalCtrlRef.current = null;
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.removeEventListener('pageshow', onResume);
      window.removeEventListener('focus', onResume);
      document.removeEventListener('visibilitychange', onVisibility);
      if (mobileTrack) {
        mobileTrack.removeEventListener('scroll', onMobileScroll);
      }
    };
  }, [goToChapter, handleNavigateTo, setActiveChapterIndex, setInVerticalSection]);

  return (
    <div className="relative w-full">
      <PetalLoader
        onOpenProgress={handleLoaderOpenProgress}
        onOpenComplete={handleLoaderOpenComplete}
      />

      {/* Slim Top Navigation (fixed, never inside a transformed ancestor) */}
      <div
        ref={fixedUiRef}
        className="fixed inset-x-0 top-0 z-30"
        style={{
          pointerEvents: loaderDone ? 'auto' : 'none',
          transition: `opacity 300ms ${EASING.soft}`,
        }}
      >
        <TopNav onNavigateTo={handleNavigateTo} />
      </div>

      <main className="relative z-10">
        {/* Desktop (>=1024px): strict 3-zone grid with 1500ms horizontal glide */}
        <div
          ref={desktopStageRef}
          className="hidden lg:block relative h-[100dvh] w-full overflow-hidden bg-transparent"
        >
          {/* Tiny static tiled grain (never animated) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 static-grain" />

          {/* Horizontal translate3d track (bouquet + ghost word only) */}
          <div
            ref={desktopTrackRef}
            className="relative z-[2] flex h-[100dvh] w-max"
          >
            {BOUQUETS.map((bouquet, idx) => (
              <ChapterSection
                key={bouquet.id}
                bouquet={bouquet}
                variant="desktop-media"
                isActive={idx === activeChapterIndex}
                isPriorityImage={
                  idx === 0 ||
                  idx === 1 ||
                  idx === activeChapterIndex ||
                  idx === activeChapterIndex + 1 ||
                  idx === activeChapterIndex - 1
                }
              />
            ))}
          </div>

          {/* Anchored text layer (never slides across the screen or gets cut in half) */}
          {BOUQUETS.map((bouquet, idx) => (
            <ChapterSection
              key={`${bouquet.id}-text`}
              bouquet={bouquet}
              variant="desktop-text"
              isActive={idx === activeChapterIndex}
              isPriorityImage={false}
            />
          ))}
        </div>

        {/* Tablet & Mobile (<1024px): single column with horizontal swipe */}
        <div ref={mobileWrapRef} className="lg:hidden relative w-full overflow-x-clip">
          <div
            ref={mobileTrackRef}
            className="no-scrollbar flex w-full overflow-x-auto snap-x snap-mandatory overscroll-x-contain"
            style={{ touchAction: 'pan-y' }}
          >
            {BOUQUETS.map((bouquet, idx) => (
              <ChapterSection
                key={bouquet.id}
                bouquet={bouquet}
                variant="mobile"
                isActive={idx === activeChapterIndex}
                isPriorityImage={
                  idx === 0 ||
                  idx === 1 ||
                  idx === activeChapterIndex ||
                  idx === activeChapterIndex + 1
                }
              />
            ))}
          </div>
        </div>

        {/* Vertical Atelier, Seven Bouquets Grid, Closing CTA & Footer */}
        <div ref={verticalSectionRef}>
          <FinaleSection />
        </div>
      </main>

      {/* Floating bottom-left Order by Email button (hidden on mobile where chapter order button is visible) */}
      <div
        ref={fixedIgRef}
        className={`hidden md:block fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-5 z-30 transition-opacity duration-300 ${
          inVerticalSection ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{ transitionTimingFunction: EASING.soft }}
      >
        <button
          type="button"
          onClick={() => openBouquetOrder(`bouquet-0${activeChapterIndex + 1}`)}
          aria-label={`Order by Email (${SITE_CONFIG.brand.email})`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#5B2A86] px-4 py-2.5 text-[#F7F0FC] border border-[#D5B8E4]/35 transition-[background-color,transform] duration-300 hover:bg-[#4A2070] active:scale-[0.98] touch-manipulation"
          style={{ transitionTimingFunction: EASING.soft }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-4 w-4 text-[#E7D7F1]"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M3.5 6.5 L12 13 L20.5 6.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-ui-label">Order by Email</span>
        </button>
      </div>

      {/* Bottom-right scalloped stamp button (hidden on phones) */}
      <div
        ref={fixedStampRef}
        className="hidden sm:block fixed bottom-[max(10px,env(safe-area-inset-bottom))] right-5 z-30"
      >
        <RotatingCornerStamp onClick={openCustomOrder} />
      </div>

      {/* Single root background backdrop behind the canvas (updated in OKLab during glide) */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: `radial-gradient(circle at 60% 48%, ${BOUQUETS[0].palette.radialGlow} 0%, transparent 56%), linear-gradient(155deg, ${BOUQUETS[0].palette.bgFrom} 0%, ${BOUQUETS[0].palette.bgTo} 100%)`,
        }}
      />

      {/* Root-mounted single falling-petals canvas (strictly behind bouquet & text, above background) */}
      <canvas
        ref={petalCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] h-[100dvh] w-full"
        style={{ opacity: inVerticalSection ? 0 : 1 }}
      />

      {/* Ref-driven smooth doodle cursor (desktop fine-pointer only) */}
      <CustomCursor />

      {/* Code-split Instagram DM Order Drawer */}
      {orderTarget && <OrderDrawer />}
    </div>
  );
}
