/**
 * Single source of truth for all Everbloom easing curves, durations,
 * and perceptually uniform OKLab color interpolation.
 */

export const EASING = {
  /** Large movements: loader open, page glide */
  inOut: 'cubic-bezier(0.76, 0, 0.24, 1)',
  /** Entrances: text, drawer, toast, modals */
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Hovers and small UI changes */
  soft: 'cubic-bezier(0.33, 1, 0.68, 1)',
  /** Smooth sine curve for idle float and breathing pulse */
  sine: 'cubic-bezier(0.37, 0, 0.63, 1)',
} as const;

export const DURATION = {
  loaderOpenMs: 1400,
  loaderReducedMs: 400,
  loaderMinIntroMs: 1800,
  pageGlideMs: 1500,
  pageReducedMs: 400,
  textEnterMs: 750,
  textStaggerMs: 70,
  drawerOpenMs: 600,
  drawerCloseMs: 400,
  hoverMs: 300,
  idleFloatSec: 6,
} as const;

function solveCubicBezier(
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  x: number
): number {
  const clamped = Math.max(0, Math.min(1, x));
  if (clamped === 0 || clamped === 1) return clamped;

  const sampleX = (t: number) =>
    3 * (1 - t) * (1 - t) * t * p1x +
    3 * (1 - t) * t * t * p2x +
    t * t * t;
  const sampleDX = (t: number) =>
    3 * (1 - t) * (1 - t) * p1x +
    6 * (1 - t) * t * (p2x - p1x) +
    3 * t * t * (1 - p2x);
  const sampleY = (t: number) =>
    3 * (1 - t) * (1 - t) * t * p1y +
    3 * (1 - t) * t * t * p2y +
    t * t * t;

  let t = clamped;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(t) - clamped;
    if (Math.abs(err) < 1e-5) break;
    const dx = sampleDX(t);
    if (Math.abs(dx) < 1e-5) break;
    t -= err / dx;
  }
  return sampleY(Math.max(0, Math.min(1, t)));
}

/** cubic-bezier(0.76, 0, 0.24, 1) */
export const easeInOut = (t: number): number =>
  solveCubicBezier(0.76, 0, 0.24, 1, t);

/** cubic-bezier(0.16, 1, 0.3, 1) */
export const easeOut = (t: number): number =>
  solveCubicBezier(0.16, 1, 0.3, 1, t);

/** cubic-bezier(0.33, 1, 0.68, 1) */
export const easeSoft = (t: number): number =>
  solveCubicBezier(0.33, 1, 0.68, 1, t);

export interface OKLabColor {
  L: number;
  a: number;
  b: number;
  alpha: number;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const cl = Math.max(0, Math.min(1, c));
  return cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055;
}

function rgbToOklab(r8: number, g8: number, b8: number, alpha: number): OKLabColor {
  const r = srgbToLinear(r8 / 255);
  const g = srgbToLinear(g8 / 255);
  const b = srgbToLinear(b8 / 255);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
    alpha,
  };
}

export function parseToOklab(input: string): OKLabColor {
  const s = input.trim();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split('')
            .map((ch) => ch + ch)
            .join('')
        : hex;
    return rgbToOklab(
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
      1
    );
  }
  const m = s.match(/rgba?\(([^)]+)\)/i);
  if (m) {
    const parts = m[1].split(',').map((p) => parseFloat(p.trim()));
    return rgbToOklab(
      parts[0] || 0,
      parts[1] || 0,
      parts[2] || 0,
      parts.length >= 4 && !Number.isNaN(parts[3]) ? parts[3] : 1
    );
  }
  return rgbToOklab(231, 215, 241, 1);
}

/**
 * Interpolates two colors in OKLab space so light-to-dark transitions
 * stay vibrant and never pass through a dull grey midpoint.
 */
export function lerpOklab(c1: OKLabColor, c2: OKLabColor, t: number): string {
  const L = c1.L + (c2.L - c1.L) * t;
  const a = c1.a + (c2.a - c1.a) * t;
  const b = c1.b + (c2.b - c1.b) * t;
  const alpha = c1.alpha + (c2.alpha - c1.alpha) * t;

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = Math.round(linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) * 255);
  const g = Math.round(linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) * 255);
  const bl = Math.round(linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) * 255);

  return alpha >= 0.995
    ? `rgb(${r}, ${g}, ${bl})`
    : `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
}
