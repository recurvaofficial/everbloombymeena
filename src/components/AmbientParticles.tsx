'use client';

import React, { useEffect, useRef } from 'react';
import { BOUQUETS } from '@/data/content';
import { useSceneStore } from '@/store/useSceneStore';

interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  phase: number;
  opacity: number;
}

/**
 * Ultra-lightweight ambient floating petals & leaves (DOM transform/opacity only, zero WebGL).
 * - Max 10 particles on desktop, 4 on mobile, and scaled down when hardwareConcurrency <= 4.
 * - Single shared requestAnimationFrame loop paused automatically when tab is hidden
 *   or when the section scrolls out of view.
 * - Disabled when prefers-reduced-motion is active.
 */
function AmbientParticlesInner() {
  const containerRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<(HTMLSpanElement | null)[]>([]);
  const activeIndex = useSceneStore((s) => s.activeChapterIndex);
  const inVerticalSection = useSceneStore((s) => s.inVerticalSection);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const isMobile = window.innerWidth < 768;
    const cores = navigator.hardwareConcurrency || 4;
    const maxCount = isMobile
      ? cores <= 4
        ? 3
        : 4
      : cores <= 4
        ? 6
        : 10;

    // Create particles purely via DOM so zero React state updates happen per frame
    const particles: ParticleState[] = [];
    const spans: HTMLSpanElement[] = [];
    container.innerHTML = '';

    const w = window.innerWidth;
    const h = window.innerHeight;
    const palette = BOUQUETS[useSceneStore.getState().activeChapterIndex]?.palette.particleColors || [];

    for (let i = 0; i < maxCount; i++) {
      const span = document.createElement('span');
      const size = isMobile ? 8 + (i % 3) * 3 : 10 + (i % 4) * 3.5;
      span.className = 'ambient-particle';
      span.style.width = `${size}px`;
      span.style.height = `${Math.round(size * 1.35)}px`;
      span.style.backgroundColor = palette[i % palette.length] || '#D5B8E4';
      container.appendChild(span);
      spans.push(span);

      const s = i * 1.6180339 + 0.3;
      const frac = (n: number) => n - Math.floor(n);
      particles.push({
        x: frac(Math.sin(s * 12.9898) * 43758.5453) * w,
        y: frac(Math.sin(s * 78.233) * 23421.631) * h,
        vx: (frac(Math.sin(s * 39.425) * 19384.12) - 0.5) * 14,
        vy: 10 + frac(Math.sin(s * 91.11) * 5123.4) * 14,
        rot: frac(Math.sin(s * 53.3) * 7712.9) * 360,
        vRot: (i % 2 === 0 ? 1 : -1) * (8 + (i % 3) * 5),
        size,
        phase: frac(Math.sin(s * 17.7) * 9182.3) * Math.PI * 2,
        opacity: isMobile ? 0.24 : 0.22 + (i % 3) * 0.08,
      });
    }
    nodesRef.current = spans;

    let rafId = 0;
    let lastTime = 0;
    let running = false;
    let isVisibleInViewport = true;

    const tick = (now: number) => {
      if (!running) return;
      const dt = lastTime ? Math.min(0.05, (now - lastTime) * 0.001) : 0.016;
      lastTime = now;

      const cw = window.innerWidth;
      const ch = window.innerHeight;
      const t = now * 0.001;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += (p.vx + Math.sin(t * 0.6 + p.phase) * 9) * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        if (p.y > ch + 28) {
          p.y = -24;
          p.x = Math.random() * cw;
        }
        if (p.x > cw + 28) p.x = -24;
        if (p.x < -28) p.x = cw + 24;

        const el = spans[i];
        if (el) {
          el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(1)}deg)`;
          el.style.opacity = `${p.opacity.toFixed(2)}`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || document.hidden || !isVisibleInViewport) return;
      running = true;
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(rafId);
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleInViewport = entries.some((e) => e.isIntersecting);
        if (isVisibleInViewport) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      container.innerHTML = '';
      nodesRef.current = [];
    };
  }, []);

  // Tint existing DOM particles smoothly when active chapter changes (no loop restart)
  useEffect(() => {
    const palette = BOUQUETS[activeIndex]?.palette.particleColors || [];
    nodesRef.current.forEach((el, i) => {
      if (el && palette.length > 0) {
        el.style.backgroundColor = palette[i % palette.length];
      }
    });
  }, [activeIndex]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden transition-opacity duration-300"
      style={{ opacity: inVerticalSection ? 0 : 0.65 }}
    />
  );
}

export const AmbientParticles = React.memo(AmbientParticlesInner);
