'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from '@/data/content';
import { buildLoaderPetalCanvas } from '@/lib/petalSprites';
import { useSceneStore } from '@/store/useSceneStore';
import { EverbloomWordmark, HandDrawnBouquetDoodle } from './BrandMarks';

/**
 * Opening loader on Everbloom lavender (#E7D7F1):
 * Elegant, uncrowded ring of soft-edged textured petal sprites that visibly
 * orbit, breathe, and spiral inward into a flower corona around the stamp seal.
 */
export function PetalLoader() {
  const loaderDone = useSceneStore((s) => s.loaderDone);
  const setLoaderDone = useSceneStore((s) => s.setLoaderDone);
  const setLoaderProgress = useSceneStore((s) => s.setLoaderProgress);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'ring' | 'vortex' | 'flower' | 'zoom' | 'done'>('ring');
  const skippedRef = useRef(false);

  const finishNow = useCallback(() => {
    if (skippedRef.current) return;
    skippedRef.current = true;
    setPhase('zoom');
    setLoaderProgress(1);
    setTimeout(() => {
      setPhase('done');
      setLoaderDone(true);
    }, 520);
  }, [setLoaderDone, setLoaderProgress]);

  useEffect(() => {
    if (loaderDone) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const timer = setTimeout(finishNow, 350);
      return () => clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#6C059E', '#5B2A86', '#9A7BC8', '#B83A6B', '#C9776B'];
    const sprites = colors.map((col, idx) => buildLoaderPetalCanvas(col, idx));

    const petalCount = window.innerWidth < 640 ? 14 : 22;
    const petals = Array.from({ length: petalCount }, (_, i) => ({
      angle: (i / petalCount) * Math.PI * 2,
      ringRadius: 190 + (i % 3) * 26,
      scale: 0.44 + (i % 4) * 0.11,
      spriteIdx: i % sprites.length,
      layer: i % 3,
      alpha: 0.48 + (i % 3) * 0.15,
      wobblePhase: i * 0.85,
    }));

    const startTime = performance.now();
    const totalDuration = 2500;

    const tick = (now: number) => {
      if (skippedRef.current) return;
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / totalDuration);
      setLoaderProgress(p);

      if (p < 0.32) setPhase('ring');
      else if (p < 0.78) setPhase('vortex');
      else setPhase('flower');

      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2 - 86;

      ctx.clearRect(0, 0, w, h);

      // Ease-in-out spiral convergence from orbiting ring into blooming corona
      const rawVortex = Math.max(0, Math.min(1, (p - 0.16) / 0.72));
      const easedVortex =
        rawVortex < 0.5
          ? 4 * rawVortex * rawVortex * rawVortex
          : 1 - Math.pow(-2 * rawVortex + 2, 3) / 2;

      const scaleFactor = Math.min(1, w / 540);

      for (let i = 0; i < petals.length; i++) {
        const pt = petals[i];
        const targetRadius = (48 + pt.layer * 18) * scaleFactor;
        const startRadius = pt.ringRadius * scaleFactor;
        const breathe = Math.sin(elapsed * 0.0032 + pt.wobblePhase) * 8 * (1 - easedVortex);
        const radius = startRadius + (targetRadius - startRadius) * easedVortex + breathe;

        // Visible continuous rotation + spiral pull
        const spin = pt.angle + elapsed * 0.0018 + easedVortex * Math.PI * 1.65;
        const x = cx + Math.cos(spin) * radius;
        const y = cy + Math.sin(spin) * radius;

        const tilt = Math.sin(elapsed * 0.004 + pt.wobblePhase) * 0.25;
        const dynamicScale = pt.scale * (0.88 + easedVortex * 0.22);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(spin + Math.PI / 2 + tilt);
        ctx.globalAlpha = pt.alpha * (1 - Math.max(0, (p - 0.88) / 0.12) * 0.35);
        const sprite = sprites[pt.spriteIdx];
        const sw = sprite.width * dynamicScale;
        const sh = sprite.height * dynamicScale;
        ctx.drawImage(sprite, -sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      }

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishNow();
      }
    };

    rafId = requestAnimationFrame(tick);

    const onEarlyExit = () => finishNow();
    window.addEventListener('wheel', onEarlyExit, { once: true, passive: true });
    window.addEventListener('touchstart', onEarlyExit, { once: true, passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('wheel', onEarlyExit);
      window.removeEventListener('touchstart', onEarlyExit);
    };
  }, [loaderDone, finishNow, setLoaderProgress]);

  if (phase === 'done' || loaderDone) return null;

  const isFlowerOrZoom = phase === 'flower' || phase === 'zoom';

  return (
    <div
      role="status"
      aria-label="Loading Everbloom by Meena"
      onClick={finishNow}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#E7D7F1] text-[#5B2A86] transition-[transform,opacity] duration-500 ease-in-out cursor-pointer ${
        phase === 'zoom' ? 'scale-[1.85] opacity-0 pointer-events-none' : 'scale-100 opacity-100'
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.45) 0%, rgba(231,215,241,0) 60%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 film-grain opacity-30" />

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div
          className={`relative mb-5 flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border-2 border-dashed border-[#5B2A86]/40 bg-[#E7D7F1]/95 shadow-md transition-[transform,opacity] duration-500 ease-in-out ${
            isFlowerOrZoom ? 'scale-100 opacity-100 rotate-0' : 'scale-85 opacity-80 -rotate-6'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/stamp-icon.png"
            alt="Everbloom stamp seal"
            className="h-20 w-20 sm:h-24 sm:w-24 object-contain"
          />
          <HandDrawnBouquetDoodle
            className={`absolute -bottom-2 -right-2 h-8 w-8 text-[#5B2A86] transition-opacity duration-300 ease-in-out ${
              isFlowerOrZoom ? 'opacity-90' : 'opacity-0'
            }`}
          />
        </div>

        <EverbloomWordmark className="text-[#5B2A86]" />

        <p className="font-mono-label mt-4 text-[#2A1140]/80">
          {SITE_CONFIG.loader.monoTagline}
        </p>

        <span className="font-mono-label mt-6 inline-flex items-center gap-2 rounded-full border border-[#5B2A86]/25 bg-white/50 px-3.5 py-1.5 text-[10px] text-[#5B2A86]">
          {SITE_CONFIG.loader.hint}
        </span>
      </div>
    </div>
  );
}
