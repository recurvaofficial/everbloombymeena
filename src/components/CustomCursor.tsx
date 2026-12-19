'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EASING } from '@/lib/motion';

/**
 * Single authoritative Everbloom custom cursor.
 * - Mounted in a portal on document.body (outside every transform/filter/will-change ancestor).
 * - Layer 1: exact 7px dot (zero lag).
 * - Layer 2: 30px flower trailing with lerp 0.22 + opposite-tone 1.5px outline for visibility.
 * - Uses CSS variables --cursor-color and --cursor-outline updated per screen / glide.
 * - Zero mix-blend-mode, backdrop-filter, blur, or elementFromPoint in rAF.
 * - Disabled on touch / coarse-pointer devices.
 */
function CustomCursorInner() {
  const [mounted, setMounted] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const flowerOuterRef = useRef<HTMLDivElement>(null);
  const flowerInnerRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canHoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const hasTouch = navigator.maxTouchPoints > 0;
    if (!canHoverFine || (isCoarse && hasTouch)) return;

    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const dot = dotRef.current;
    const flowerOuter = flowerOuterRef.current;
    const flowerInner = flowerInnerRef.current;
    const ring = ringRef.current;
    if (!dot || !flowerOuter || !flowerInner || !ring) return;

    let tx = 0;
    let ty = 0;
    let fx = 0;
    let fy = 0;
    let hasPointer = false;
    let isVisible = false;
    let isHovering = false;
    let isPressed = false;
    let rafId = 0;
    let running = false;
    let lastMoveTs = 0;

    const html = document.documentElement;

    // Failsafe: remove custom-cursor class if no pointermove arrives within 3s
    const noMoveTimer = window.setTimeout(() => {
      if (!hasPointer) {
        html.classList.remove('has-custom-cursor');
      }
    }, 3000);

    const applyVisibility = (show: boolean) => {
      isVisible = show;
      const op = show ? '1' : '0';
      dot.style.opacity = op;
      flowerOuter.style.opacity = op;
    };

    const applyInnerState = () => {
      const scale = isPressed ? 0.85 : isHovering ? 1.5 : 1;
      flowerInner.style.transform = `scale(${scale})`;
      ring.style.opacity = isHovering ? '0.55' : '0';
      ring.style.transform = isHovering ? 'scale(1.25)' : 'scale(0.85)';
    };

    const tick = (now: number) => {
      if (document.hidden) {
        running = false;
        return;
      }

      const dx = tx - fx;
      const dy = ty - fy;
      fx += dx * 0.22;
      fy += dy * 0.22;

      flowerOuter.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0) translate(-50%, -50%)`;

      const settled = Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15;
      const idleTooLong = now - lastMoveTs > 2000;
      if (settled && idleTooLong) {
        fx = tx;
        fy = ty;
        flowerOuter.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        running = false;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (running || document.hidden) return;
      running = true;
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

      tx = e.clientX;
      ty = e.clientY;
      lastMoveTs = performance.now();

      if (!hasPointer) {
        hasPointer = true;
        fx = tx;
        fy = ty;
        html.classList.add('has-custom-cursor');
        flowerOuter.style.transform = `translate3d(${fx}px, ${fy}px, 0) translate(-50%, -50%)`;
      }

      // Layer 1 dot sits instantaneously on true hotspot
      dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;

      if (!isVisible) applyVisibility(true);
      ensureLoop();
    };

    const isInteractive = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el?.closest('a, button, [role="button"], summary'));
    };

    const onPointerOver = (e: PointerEvent) => {
      if (isInteractive(e.target)) {
        isHovering = true;
        applyInnerState();
      }
    };

    const onPointerOut = (e: PointerEvent) => {
      if (isInteractive(e.target) && !isInteractive(e.relatedTarget)) {
        isHovering = false;
        applyInnerState();
      }
    };

    const onPointerDown = () => {
      isPressed = true;
      applyInnerState();
    };

    const onPointerUp = () => {
      isPressed = false;
      applyInnerState();
    };

    const onMouseLeave = () => {
      applyVisibility(false);
    };

    const onWindowBlur = () => {
      applyVisibility(false);
      isPressed = false;
      applyInnerState();
    };

    const onVisibility = () => {
      if (document.hidden && running) {
        running = false;
        cancelAnimationFrame(rafId);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(noMoveTimer);
      running = false;
      cancelAnimationFrame(rafId);
      html.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [mounted]);

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Layer 2: 30px trailing flower (lerp 0.22) with opposite-tone 1.5px outline */}
      <div
        ref={flowerOuterRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '30px',
          height: '30px',
          zIndex: 2147483647,
          pointerEvents: 'none',
          opacity: 0,
          transform: 'translate3d(-100px, -100px, 0) translate(-50%, -50%)',
        }}
      >
        <div
          ref={flowerInnerRef}
          className="relative flex h-full w-full items-center justify-center"
          style={{
            transform: 'scale(1)',
            transition: `transform 300ms ${EASING.soft}`,
          }}
        >
          <span
            ref={ringRef}
            className="pointer-events-none absolute inset-[-5px] rounded-full border"
            style={{
              borderColor: 'var(--cursor-color)',
              opacity: 0,
              transform: 'scale(0.85)',
              transition: `transform 300ms ${EASING.soft}, opacity 300ms ${EASING.soft}`,
            }}
          />
          <svg
            viewBox="0 0 36 36"
            className="h-[30px] w-[30px]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M18 6 C21.2 2.8, 26.2 6.2, 24.4 11.2 C29.8 12.2, 29.8 18.6, 24.8 19.6 C26.6 25, 20.8 28.2, 18 23.8 C15.2 28.2, 9.4 25, 11.2 19.6 C6.2 18.6, 6.2 12.2, 11.6 11.2 C9.8 6.2, 14.8 2.8, 18 6 Z"
              style={{
                fill: 'var(--cursor-color)',
                stroke: 'var(--cursor-outline)',
                strokeWidth: 1.5,
                strokeLinejoin: 'round',
              }}
            />
            <circle
              cx="18"
              cy="15.8"
              r="2.4"
              style={{
                fill: 'var(--cursor-outline)',
              }}
            />
          </svg>
        </div>
      </div>

      {/* Layer 1: Exact 7px hotspot dot (zero lag) */}
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '7px',
          height: '7px',
          borderRadius: '9999px',
          zIndex: 2147483647,
          pointerEvents: 'none',
          opacity: 0,
          backgroundColor: 'var(--cursor-color)',
          border: '1px solid var(--cursor-outline)',
          transform: 'translate3d(-100px, -100px, 0) translate(-50%, -50%)',
        }}
      />
    </>,
    document.body
  );
}

export const CustomCursor = React.memo(CustomCursorInner);
