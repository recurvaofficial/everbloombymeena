'use client';

import React, { useState } from 'react';
import { BOUQUETS, SITE_CONFIG } from '@/data/content';
import { buildWhatsAppLink } from '@/lib/order';
import { useSceneStore } from '@/store/useSceneStore';
import { EverbloomWordmark } from './BrandMarks';

interface TopNavProps {
  onNavigateTo: (targetId: string) => void;
}

export function TopNav({ onNavigateTo }: TopNavProps) {
  const scrollProgress = useSceneStore((s) => s.scrollProgress);
  const activeChapterIndex = useSceneStore((s) => s.activeChapterIndex);
  const verticalFade = useSceneStore((s) => s.verticalFade);
  const openCustomOrder = useSceneStore((s) => s.openCustomOrder);
  const setCursorMode = useSceneStore((s) => s.setCursorMode);
  const [mobileOpen, setMobileOpen] = useState(false);

  const onLavender = verticalFade > 0.35;

  const handleNavClick = (item: (typeof SITE_CONFIG.nav)[number]) => {
    setMobileOpen(false);
    if ('action' in item) {
      if (item.action === 'custom-order') {
        openCustomOrder();
      } else if (item.action === 'whatsapp') {
        window.open(buildWhatsAppLink(), '_blank', 'noopener,noreferrer');
      }
      return;
    }
    if (item.href) {
      onNavigateTo(item.href);
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-[background-color,color,border-color] duration-300 ease-in-out ${
        onLavender
          ? 'bg-[#E7D7F1]/90 backdrop-blur-md border-b border-[#5B2A86]/12'
          : 'backdrop-blur-xs md:backdrop-blur-none bg-gradient-to-b from-black/15 to-transparent'
      }`}
      style={{
        color: onLavender ? 'var(--brand-purple-deep)' : 'var(--chapter-text)',
      }}
    >
      {/* Constant Everbloom purple horizontal progress line */}
      <div className="h-[2.5px] w-full bg-[#9A7BC8]/20">
        <div
          className="h-full transition-[width] duration-200 ease-in-out"
          style={{
            width: `${Math.min(100, Math.max(4, scrollProgress * 100)).toFixed(1)}%`,
            backgroundColor: 'var(--brand-purple-deep)',
          }}
        />
      </div>

      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-3.5 sm:px-8 md:px-10 md:py-4 lg:px-16">
        <button
          type="button"
          onClick={() => onNavigateTo('#chapter-01')}
          onMouseEnter={() => setCursorMode('interactive')}
          onMouseLeave={() => setCursorMode('default')}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B2A86] rounded-lg"
          aria-label="Everbloom by Meena — Back to Chapter 01"
        >
          <EverbloomWordmark compact />
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Primary">
          {SITE_CONFIG.nav.map((item) => {
            const isWhatsApp = 'action' in item && item.action === 'whatsapp';
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                onMouseEnter={() => setCursorMode('interactive')}
                onMouseLeave={() => setCursorMode('default')}
                className={`font-mono-label transition-[color,background-color,opacity] duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B2A86] ${
                  isWhatsApp
                    ? 'rounded-full bg-[#5B2A86] px-4 py-2 text-[#F7F0FC] hover:bg-[#4A2070] active:scale-[0.98]'
                    : 'opacity-85 hover:opacity-100 hover:underline underline-offset-4 decoration-[#9A7BC8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Mobile Chapter Indicator + Menu Toggle */}
        <div className="flex md:hidden items-center gap-2.5">
          <span className="font-mono-label tabular-nums rounded-full bg-[#5B2A86]/15 px-2.5 py-1 text-[10px]">
            {onLavender ? 'ALL' : BOUQUETS[activeChapterIndex]?.number} / 07
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="font-mono-label rounded-full border border-current/30 bg-[#E7D7F1]/20 px-3 py-1.5 text-[10px] backdrop-blur-sm"
          >
            {mobileOpen ? 'CLOSE' : 'MENU'}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden mx-4 mt-1 rounded-2xl border border-[#5B2A86]/25 bg-[#E7D7F1]/95 p-4 text-[#2A1140] shadow-xl backdrop-blur-md">
          <div className="flex flex-col gap-3">
            {SITE_CONFIG.nav.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="font-mono-label flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-[#5B2A86] hover:bg-[#5B2A86]/10"
              >
                <span>{item.label}</span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
