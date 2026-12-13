export interface GpuProfile {
  tier: 'high' | 'medium' | 'low';
  ambientPetalCount: number;
  transitionAccentCount: number;
  dpr: [number, number];
  reducedMotion: boolean;
  isMobile: boolean;
}

/**
 * Restrained particle budget:
 * - Quiet sparse background petals during hold (10-18)
 * - Active bouquet-to-bouquet corridor stream during mid-transition (20-34 pieces)
 */
export function detectGpuProfile(): GpuProfile {
  if (typeof window === 'undefined') {
    return {
      tier: 'medium',
      ambientPetalCount: 14,
      transitionAccentCount: 28,
      dpr: [1, 1.5],
      reducedMotion: false,
      isMobile: false,
    };
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile =
    window.innerWidth < 640 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;

  if (reducedMotion) {
    return {
      tier: 'low',
      ambientPetalCount: 6,
      transitionAccentCount: 0,
      dpr: [1, 1.25],
      reducedMotion: true,
      isMobile,
    };
  }

  if (isMobile || cores <= 4 || memory <= 2) {
    return {
      tier: 'low',
      ambientPetalCount: 10,
      transitionAccentCount: 20,
      dpr: [1, 1.5],
      reducedMotion: false,
      isMobile,
    };
  }

  if (cores >= 8 && memory >= 8) {
    return {
      tier: 'high',
      ambientPetalCount: 18,
      transitionAccentCount: 34,
      dpr: [1, 2],
      reducedMotion: false,
      isMobile: false,
    };
  }

  return {
    tier: 'medium',
    ambientPetalCount: 14,
    transitionAccentCount: 28,
    dpr: [1, 1.75],
    reducedMotion: false,
    isMobile: false,
  };
}
