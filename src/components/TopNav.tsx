'use client';

import React, { useEffect, useRef, useState } from 'react';
import { SITE_CONFIG } from '@/data/content';
import { useSceneStore } from '@/store/useSceneStore';
import { EverbloomWordmark } from './BrandMarks';

interface TopNavProps {
  onNavigateTo: (targetId: string) => void;
}

function TopNavInner({ onNavigateTo }: TopNavProps) {
  const inVerticalSection = useSceneStore((s) => s.inVerticalSection);
  const openCustomOrder = useSceneStore((s) => s.openCustomOrder);
  const openBouquetOrder = useSceneStore((s) => s.openBouquetOrder);
  const activeChapterIndex = useSceneStore((s) => s.activeChapterIndex);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);
  const touchStartYRef = useRef<number | null>(null);

  const openCurrentOrder = () => {
    openBouquetOrder(`bouquet-0${activeChapterIndex + 1}`);
  };

  const closeMenu = () => {
    if (menuClosing) return;
    setMenuClosing(true);
    window.setTimeout(() => {
      setMobileOpen(false);
      setMenuClosing(false);
    }, 320);
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleNavClick = (item: (typeof SITE_CONFIG.nav)[number]) => {
    if (mobileOpen) {
      setMenuClosing(true);
      window.setTimeout(() => {
        setMobileOpen(false);
        setMenuClosing(false);
      }, 320);
    }
    if ('action' in item) {
      if (item.action === 'custom-order') {
        openCustomOrder();
      } else if (item.action === 'email') {
        openCurrentOrder();
      }
      return;
    }
    if (item.href) {
      onNavigateTo(item.href);
    }
  };

  const handleSheetTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleSheetTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const dy = (e.touches[0]?.clientY ?? 0) - touchStartYRef.current;
    if (dy > 64) {
      touchStartYRef.current = null;
      closeMenu();
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 transition-[background-color,border-color] duration-300 ease-[var(--ease-soft)] pt-[env(safe-area-inset-top)] ${
        inVerticalSection
          ? 'bg-[#E7D7F1]/95 border-b border-[#5B2A86]/12'
          : 'bg-transparent'
      }`}
      style={{
        color: inVerticalSection ? 'var(--brand-purple-deep)' : 'var(--chapter-text)',
      }}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-2.5 sm:px-5 sm:py-3.5 md:px-8 md:py-4">
        <button
          type="button"
          onClick={() => onNavigateTo('#chapter-01')}
          className="min-h-[44px] flex items-center text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B2A86] rounded-lg touch-manipulation active:scale-[0.97] transition-transform duration-150"
          aria-label="Everbloom by Meena"
        >
          <EverbloomWordmark compact />
        </button>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-7" aria-label="Primary">
          {SITE_CONFIG.nav.map((item) => {
            const isEmail = 'action' in item && item.action === 'email';
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`${isEmail ? 't-button' : 't-nav'} min-h-[44px] inline-flex items-center transition-[color,background-color,opacity,transform] duration-300 ease-[var(--ease-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B2A86] touch-manipulation ${
                  isEmail
                    ? 'rounded-full bg-[#5B2A86] px-4 py-2 text-[#F7F0FC] hover:bg-[#4A2070] active:scale-[0.98]'
                    : 'opacity-85 hover:opacity-100 hover:underline underline-offset-4 decoration-[#9A7BC8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={openCurrentOrder}
            className="t-button min-h-[44px] inline-flex items-center rounded-full bg-[#5B2A86] px-3.5 text-[#F7F0FC] whitespace-nowrap touch-manipulation active:scale-[0.96] transition-transform duration-150"
          >
            Email
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="t-button min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full border border-current/30 px-3 touch-manipulation active:scale-[0.96] transition-transform duration-150"
          >
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {/* Mobile Full-Screen Sheet */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className={`absolute inset-0 bg-[rgba(30,12,50,0.45)] ${
              menuClosing ? 'drawer-backdrop-close' : 'drawer-backdrop-open'
            }`}
          />
          <div
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            className={`relative z-10 flex h-[100dvh] w-full flex-col justify-between bg-[#E7D7F1] px-6 pt-[max(20px,env(safe-area-inset-top))] pb-[max(28px,env(safe-area-inset-bottom))] text-[#2A1140] ${
              menuClosing ? 'menu-sheet-close' : 'menu-sheet-open'
            }`}
          >
            <div>
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#5B2A86]/25" aria-hidden="true" />
              <div className="flex items-center justify-between">
                <EverbloomWordmark compact className="text-[#5B2A86]" />
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label="Close navigation menu"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full border border-[#5B2A86]/25 text-[#5B2A86] touch-manipulation active:scale-[0.95] transition-transform duration-150"
                >
                  ✕
                </button>
              </div>
            </div>

            <nav className="flex flex-col gap-2 my-auto" aria-label="Mobile menu">
              {SITE_CONFIG.nav
                .filter((item) => !('action' in item && item.action === 'email'))
                .map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className="t-title min-h-[56px] flex items-center justify-between rounded-2xl px-4 text-left text-2xl text-[#5B2A86] hover:bg-[#5B2A86]/10 active:scale-[0.98] transition-transform duration-150 touch-manipulation"
                  >
                    <span>{item.label}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                ))}
            </nav>

            <button
              type="button"
              onClick={() => {
                closeMenu();
                openCurrentOrder();
              }}
              className="t-button min-h-[48px] w-full rounded-full bg-[#5B2A86] px-6 text-[#F7F0FC] touch-manipulation active:scale-[0.98] transition-transform duration-150"
            >
              Order by Email
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export const TopNav = React.memo(TopNavInner);
