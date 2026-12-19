'use client';

export type QualityTier = 'high' | 'medium' | 'low';

export interface TierProfile {
  tier: QualityTier;
  fallingPetals: number;
  dprCap: number;
  loaderPetals: number;
  parallax: boolean;
  frameCapFps: number;
  preBlurredSprites: boolean;
}

const STORAGE_KEY = 'everbloom_quality_tier_v1';

export const TIER_PROFILES: Record<QualityTier, TierProfile> = {
  high: {
    tier: 'high',
    fallingPetals: 16,
    dprCap: 2,
    loaderPetals: 5,
    parallax: true,
    frameCapFps: 60,
    preBlurredSprites: true,
  },
  medium: {
    tier: 'medium',
    fallingPetals: 8,
    dprCap: 1.5,
    loaderPetals: 3,
    parallax: true,
    frameCapFps: 60,
    preBlurredSprites: true,
  },
  low: {
    tier: 'low',
    fallingPetals: 4,
    dprCap: 1,
    loaderPetals: 0,
    parallax: false,
    frameCapFps: 30,
    preBlurredSprites: false,
  },
};

function readStoredTier(): QualityTier | null {
  try {
    const val = window.sessionStorage.getItem(STORAGE_KEY);
    if (val === 'high' || val === 'medium' || val === 'low') return val;
  } catch {
    // Ignore storage access errors in private browsing
  }
  return null;
}

function writeStoredTier(tier: QualityTier): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, tier);
  } catch {
    // Ignore storage access errors
  }
}

export function detectQualityTier(): TierProfile {
  if (typeof window === 'undefined') return TIER_PROFILES.medium;

  const stored = readStoredTier();
  if (stored) return TIER_PROFILES[stored];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const saveData = Boolean(conn?.saveData);
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const isTouchOrSmall =
    window.innerWidth < 1024 ||
    window.matchMedia('(pointer: coarse)').matches;

  let tier: QualityTier = 'medium';

  if (
    reducedMotion ||
    saveData ||
    (isTouchOrSmall &&
      ((typeof cores === 'number' && cores <= 4) ||
        (typeof mem === 'number' && mem <= 4))) ||
    (typeof cores === 'number' && cores <= 2)
  ) {
    tier = 'low';
  } else if (
    !isTouchOrSmall &&
    ((cores === undefined && mem === undefined) ||
      ((cores === undefined || cores >= 8) && (mem === undefined || mem >= 8)))
  ) {
    tier = 'high';
  }

  writeStoredTier(tier);
  return TIER_PROFILES[tier];
}

/**
 * Steps down one quality tier and persists it for the rest of the session.
 * Never steps back up in the same session.
 */
export function stepDownQualityTier(current: QualityTier): TierProfile {
  const next: QualityTier = current === 'high' ? 'medium' : 'low';
  if (typeof window !== 'undefined') {
    writeStoredTier(next);
  }
  return TIER_PROFILES[next];
}
