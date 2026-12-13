'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSceneStore } from '@/store/useSceneStore';

/**
 * Hand-drawn Everbloom doodle flower cursor (fine-pointer mouse devices only).
 * - Hidden over text, links, non-bouquet buttons, and form fields.
 * - Subtly tilts/sways with pointer velocity.
 * - On held bouquet hover, blooms open with a hand-lettered script "shake" label
 *   and sketchy underline (no circle ring or flat purple disc).
 */
export function CustomCursor() {
  const cursorMode = useSceneStore((s) => s.cursorMode);
  const chapterFloat = useSceneStore((s) => s.chapterFloat);
  const activeChapterIndex = useSceneStore((s) => s.activeChapterIndex);
  const verticalFade = useSceneStore((s) => s.verticalFade);

  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hiddenOverControl, setHiddenOverControl] = useState(false);

  const glyphRef = useRef<HTMLDivElement>(null);
  const target = useRef({ x: -100, y: -100 });
  const pos = useRef({ x: -100, y: -100 });
  const prevTarget = useRef({ x: -100, y: -100 });
  const tiltRef = useRef(0);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    const enableRaf = requestAnimationFrame(() => {
      setEnabled(true);
    });
    document.body.classList.add('has-custom-cursor');

    const onMove = (e: PointerEvent) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
      setVisible(true);

      const el = e.target as HTMLElement | null;
      const overBouquet = Boolean(el?.closest('[data-bouquet-interactive="true"]'));
      const overInteractiveOrText =
        !overBouquet &&
        Boolean(
          el?.closest(
            'a, button, input, textarea, select, label, p, h1, h2, h3, [role="dialog"]'
          )
        );
      setHiddenOverControl(overInteractiveOrText);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let rafId = 0;
    const animate = (now: number) => {
      pos.current.x += (target.current.x - pos.current.x) * 0.22;
      pos.current.y += (target.current.y - pos.current.y) * 0.22;

      const vx = target.current.x - prevTarget.current.x;
      prevTarget.current.x = target.current.x;
      prevTarget.current.y = target.current.y;

      // Subtle velocity tilt + gentle organic wobble
      const desiredTilt = Math.max(-22, Math.min(22, vx * 1.15));
      tiltRef.current += (desiredTilt - tiltRef.current) * 0.16;
      const idleSway = Math.sin(now * 0.0028) * 5;

      if (glyphRef.current) {
        glyphRef.current.style.transform = `translate3d(${pos.current.x.toFixed(1)}px, ${pos.current.y.toFixed(1)}px, 0) translate(-40%, -40%) rotate(${(tiltRef.current + idleSway).toFixed(1)}deg)`;
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(enableRaf);
      cancelAnimationFrame(rafId);
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!enabled) return null;

  const isChapterHeld =
    verticalFade < 0.1 && Math.abs(chapterFloat - activeChapterIndex) < 0.12;
  const isBouquet = cursorMode === 'bouquet' && isChapterHeld;
  const showCursor = visible && !hiddenOverControl;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[70] transition-opacity duration-200 ease-in-out ${
        showCursor ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    >
      <div ref={glyphRef} className="fixed left-0 top-0 flex items-center gap-1.5">
        {/* Hand-drawn Everbloom 5-petal doodle flower */}
        <svg
          viewBox="0 0 40 40"
          fill="none"
          className={`transition-[transform,width,height] duration-300 ease-in-out drop-shadow-[0_2px_6px_rgba(231,215,241,0.55)] ${
            isBouquet ? 'h-9 w-9 rotate-45 scale-110' : 'h-6 w-6 rotate-0 scale-100'
          }`}
        >
          <path
            d="M20 7 C23.5 3.5, 29 7, 27 12.5 C33 13.5, 33 20.5, 27.5 21.5 C29.5 27.5, 23 31, 20 26 C17 31, 10.5 27.5, 12.5 21.5 C7 20.5, 7 13.5, 13 12.5 C11 7, 16.5 3.5, 20 7 Z"
            fill={isBouquet ? '#D5B8E4' : '#E7D7F1'}
            stroke="#5B2A86"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle
            cx="20"
            cy="17.5"
            r="2.6"
            fill={isBouquet ? '#5B2A86' : '#9A7BC8'}
            stroke="#5B2A86"
            strokeWidth="1.4"
          />
        </svg>

        {/* Hand-lettered script cue with sketchy underline on held bouquet hover */}
        <div
          className={`flex flex-col items-start transition-[transform,opacity] duration-250 ease-in-out ${
            isBouquet
              ? 'opacity-100 translate-x-0 scale-100'
              : 'opacity-0 -translate-x-1.5 scale-90'
          }`}
        >
          <span
            className="font-script text-xl leading-none text-[#E7D7F1] drop-shadow-[0_1px_4px_rgba(42,17,64,0.85)]"
            style={{ WebkitTextStroke: '0.4px #5B2A86' }}
          >
            shake
          </span>
          <svg
            viewBox="0 0 56 10"
            fill="none"
            className="w-11 h-2 -mt-0.5 drop-shadow-[0_1px_2px_rgba(42,17,64,0.6)]"
          >
            <path
              d="M2 6 Q 16 2, 28 5.5 T 54 4"
              stroke="#D5B8E4"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
