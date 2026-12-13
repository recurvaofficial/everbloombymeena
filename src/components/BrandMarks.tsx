'use client';

import React, { useId } from 'react';
import { SITE_CONFIG } from '@/data/content';

/**
 * Hand-drawn bouquet doodle SVG faithful to the Everbloom by Meena logo & stamp.
 */
export function HandDrawnBouquetDoodle({
  className = 'w-12 h-12',
  strokeColor = 'currentColor',
  fillColor = '#D5B8E4',
}: {
  className?: string;
  strokeColor?: string;
  fillColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Floating doodle dots */}
      <circle cx="42" cy="18" r="2.2" stroke={strokeColor} strokeWidth="2" />
      <circle cx="56" cy="13" r="1.9" stroke={strokeColor} strokeWidth="2" />
      <circle cx="71" cy="16" r="2.2" stroke={strokeColor} strokeWidth="2" />
      <circle cx="84" cy="24" r="1.8" stroke={strokeColor} strokeWidth="2" />
      <circle cx="29" cy="28" r="1.8" stroke={strokeColor} strokeWidth="2" />

      {/* Leaf doodles */}
      <path
        d="M28 50 C20 43, 18 36, 26 36 C33 36, 36 44, 32 50 Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M89 44 C95 36, 102 36, 101 44 C100 50, 92 52, 87 48 Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Four bubbly 5-petal chenille flowers */}
      <g stroke={strokeColor} strokeWidth="2.5" strokeLinejoin="round">
        <path
          d="M44 27 C49 23, 55 27, 53 33 C59 35, 57 42, 51 42 C49 48, 41 47, 40 41 C34 41, 33 34, 39 32 C37 26, 41 24, 44 27 Z"
          fill={fillColor}
        />
        <circle cx="46" cy="35" r="2.4" fill="none" />

        <path
          d="M65 25 C70 21, 76 26, 74 32 C80 34, 78 41, 72 41 C70 47, 62 46, 61 40 C55 40, 54 33, 60 31 C58 25, 62 23, 65 25 Z"
          fill={fillColor}
        />
        <circle cx="67" cy="33" r="2.3" fill="none" />

        <path
          d="M80 38 C85 34, 92 39, 89 45 C95 48, 92 55, 86 55 C84 60, 76 59, 75 53 C69 53, 68 46, 74 44 C73 38, 77 36, 80 38 Z"
          fill={fillColor}
        />
        <circle cx="81" cy="46" r="2.4" fill="none" />

        <path
          d="M54 44 C59 40, 66 45, 63 51 C69 54, 66 61, 60 61 C58 66, 50 65, 49 59 C43 59, 42 52, 48 50 C47 44, 51 42, 54 44 Z"
          fill={fillColor}
        />
        <circle cx="55" cy="52" r="2.4" fill="none" />
      </g>

      {/* Hand-drawn bouquet cone wrap */}
      <path
        d="M24 58 C38 62, 46 65, 58 65 C72 65, 82 61, 95 55 C88 73, 76 86, 63 92 C71 102, 77 110, 81 118 C67 124, 52 124, 38 118 C43 109, 49 100, 57 92 C42 84, 31 72, 24 58 Z"
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Ribbon bow */}
      <path
        d="M57 91 C48 86, 43 89, 44 96 C45 100, 52 97, 57 93 Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="M62 91 C71 86, 76 89, 75 96 C74 100, 67 97, 62 93 Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <circle cx="59.5" cy="92" r="3.5" fill={fillColor} stroke={strokeColor} strokeWidth="2.3" />
      <path
        d="M56 84 L58 88 M63 84 L61 88 M58 97 L55 108 M61 97 L64 108"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Primary "Everbloom / by Meena" wordmark matching the warm handmade logo.
 */
export function EverbloomWordmark({
  compact = false,
  showDoodle = false,
  className = '',
}: {
  compact?: boolean;
  showDoodle?: boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      {showDoodle && (
        <HandDrawnBouquetDoodle
          className={compact ? 'w-9 h-9 mb-0.5' : 'w-14 h-14 mb-1'}
          strokeColor="currentColor"
          fillColor="var(--brand-purple-soft)"
        />
      )}
      <span
        className={`font-display leading-none tracking-[-0.02em] ${
          compact ? 'text-[1.45rem] sm:text-[1.65rem]' : 'text-[2.45rem] sm:text-[3.1rem]'
        }`}
      >
        {SITE_CONFIG.brand.name}
      </span>
      <span
        className={`font-script leading-none tracking-[0.04em] opacity-85 ${
          compact ? 'text-[0.95rem] -mt-0.5' : 'text-[1.35rem] sm:text-[1.55rem] mt-0.5'
        }`}
      >
        {SITE_CONFIG.brand.signature}
      </span>
    </div>
  );
}

/**
 * Bottom-right rotating scalloped postage-stamp seal.
 * Rotates slowly with page scroll and counter-rotates on hover.
 */
export function RotatingCornerStamp({
  scrollProgress,
  onClick,
}: {
  scrollProgress: number;
  onClick?: () => void;
}) {
  const pathId = useId();
  const rotationDeg = scrollProgress * 360;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Scroll to explore bouquets or open custom order"
      className="group relative flex h-14 w-14 sm:h-16 sm:w-16 md:h-[68px] md:w-[68px] items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B2A86]"
      title="Handmade · Fuzzy Forever"
    >
      {/* Outer rotating circular text + scalloped seal */}
      <div
        className="absolute inset-0 transition-transform duration-700 ease-in-out group-hover:-rotate-45"
        style={{ transform: `rotate(${rotationDeg.toFixed(1)}deg)` }}
      >
        <svg viewBox="0 0 140 140" className="h-full w-full overflow-visible">
          <defs>
            <path
              id={pathId}
              d="M 70, 70 m -50, 0 a 50,50 0 1,1 100,0 a 50,50 0 1,1 -100,0"
            />
          </defs>
          {/* Scalloped ring */}
          <circle
            cx="70"
            cy="70"
            r="63"
            fill="rgba(231, 215, 241, 0.88)"
            stroke="var(--brand-purple-deep)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
          />
          <circle
            cx="70"
            cy="70"
            r="39"
            fill="none"
            stroke="var(--brand-purple-mid)"
            strokeWidth="1.2"
          />
          <text
            fill="var(--brand-purple-deep)"
            fontSize="8.6"
            fontWeight="600"
            letterSpacing="2.2"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            <textPath href={`#${pathId}`} startOffset="0%">
              HANDMADE · FUZZY FOREVER · SCROLL TO OPEN ·
            </textPath>
          </text>
        </svg>
      </div>

      {/* Central scalloped stamp artwork */}
      <div className="relative z-10 flex h-7 w-7 sm:h-8 sm:w-8 md:h-9 md:w-9 items-center justify-center rounded-full bg-[#E7D7F1] p-0.5 border border-[#5B2A86]/25 transition-transform duration-300 ease-in-out group-active:scale-95">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/stamp-icon.png"
          alt="Everbloom stamp"
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </div>
    </button>
  );
}
