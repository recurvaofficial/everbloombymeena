'use client';

import {
  detectQualityTier,
  stepDownQualityTier,
  type TierProfile,
} from './qualityTier';

type SpriteKind = 'petal' | 'leaf' | 'tendril' | 'pearl';

export const PETAL_CONFIG = {
  desktopCount: 16,
  mobileCount: 8,
  lowEndCount: 4,
  minCount: 4,
  reducedMotionSpeedScale: 0.4, // 40% speed, no sway, no rotation
  minSize: 14,
  maxSize: 48,
  minSpeed: 20, // px/s
  maxSpeed: 60, // px/s
  minSway: 10, // px
  maxSway: 30, // px
  minOpacity: 0.45,
  maxOpacity: 0.9,
  glideSpeedBoost: 1.5,
  autoDegradeFrames: 60,
  autoDegradeAvgMs: 22,
  watchdogIntervalMs: 2000,
} as const;

export interface PetalDebugSnapshot {
  fps: number;
  count: number;
  tier: string;
  reducedMotion: boolean;
  running: boolean;
  canvasSize: string;
  lastFrameMs: number;
  p0x: number;
  p0y: number;
}

interface FallingParticle {
  kind: SpriteKind;
  x: number;
  y: number;
  size: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  rot: number;
  vRot: number;
  opacity: number;
  isFar: boolean;
  slot: number;
}

function safeNum(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function addChenilleFuzz(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  color: string,
  radius: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.68;
  for (let i = 0; i < points.length; i += 2) {
    const p = points[i];
    const next = points[(i + 1) % points.length];
    const dx = next.x - p.x;
    const dy = next.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const jitter = (i % 4 === 0 ? 1.2 : 0.85) * radius;
    ctx.beginPath();
    ctx.moveTo(p.x - nx * 0.9, p.y - ny * 0.9);
    ctx.lineTo(p.x + nx * jitter, p.y + ny * jitter);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSharpSprite(kind: SpriteKind, color: string): HTMLCanvasElement {
  const size = 72;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (kind === 'petal') {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const rx = 13 * (1 + 0.14 * Math.sin(a * 2));
      const ry = 22;
      pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    }
    const grad = ctx.createRadialGradient(cx, cy - 5, 2, cx, cy + 3, 24);
    grad.addColorStop(0, color);
    grad.addColorStop(0.84, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    addChenilleFuzz(ctx, pts, color, 3.2);
  } else if (kind === 'leaf') {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const taper = 0.52 + 0.48 * Math.sin(Math.abs(a - Math.PI / 2));
      pts.push({
        x: cx + Math.cos(a) * 11 * taper,
        y: cy + Math.sin(a) * 24,
      });
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    addChenilleFuzz(ctx, pts, color, 2.8);
  } else if (kind === 'tendril') {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36;
      pts.push({
        x: cx - 24 + t * 48,
        y: cy + Math.sin(t * Math.PI * 4.5) * 7,
      });
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    addChenilleFuzz(ctx, pts, color, 2.8);
  } else {
    const g = ctx.createRadialGradient(cx - 3.5, cy - 3.5, 1.5, cx, cy, 12);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function bakeBlurredSprite(sharp: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sharp.width;
  out.height = sharp.height;
  const ctx = out.getContext('2d');
  if (!ctx) return sharp;

  const offsets = [
    [-3, 0], [3, 0], [0, -3], [0, 3],
    [-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2],
    [0, 0],
  ];
  ctx.globalAlpha = 0.16;
  for (const [ox, oy] of offsets) {
    ctx.drawImage(sharp, ox, oy);
  }
  return out;
}

interface SpritePair {
  sharp: HTMLCanvasElement;
  blurred: HTMLCanvasElement;
}

/**
 * Always-moving falling-petals controller:
 * - Mounted ONCE at app root (never unmounted or resized to 0x0 on mobile/desktop).
 * - With prefers-reduced-motion or Low quality tier, petals keep falling at 40% speed
 *   with zero sway and zero rotation (never frozen).
 * - Watchdog every 2s restarts the loop & refills particles if stalled or context lost.
 */
export class FallingPetalsController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private palettes: string[][];
  private profile: TierProfile;
  private sprites = new Map<string, SpritePair>();
  private particles: FallingParticle[] = [];
  private targetCount: number = PETAL_CONFIG.minCount;
  private vw = 1;
  private vh = 1;
  private rafId = 0;
  private watchdogId = 0;
  private running = false;
  private visible = true;
  private lastTs = 0;
  private lastDrawTs = 0;
  private lastRafHeartbeat = 0;
  private lastFrameMs = 16;
  private fps = 60;
  private reducedMotion = false;
  private frameSampleCount = 0;
  private frameSampleSum = 0;
  private degradedOnce = false;

  private fromIdx = 0;
  private toIdx = 0;
  private blendT = 0;
  private speedMultiplier = 1;

  constructor(canvas: HTMLCanvasElement, palettes: string[][], reducedMotion: boolean) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.palettes = palettes;
    this.reducedMotion = reducedMotion;
    this.profile = detectQualityTier();
    this.targetCount = this.computeTargetCount();

    this.resize(window.innerWidth, window.innerHeight);
    this.initParticles(true);

    // Build initial sprites synchronously so frame 1 is never empty
    this.getSprite('leaf', '#55733B');
    this.getSprite('tendril', '#55733B');
    this.getSprite('pearl', '#F6F0EC');
    (this.palettes[0] || ['#D5B8E4']).forEach((c) => this.getSprite('petal', c));

    // Watchdog every 2s: restart if stalled or particle count mismatched
    this.watchdogId = window.setInterval(() => {
      if (document.hidden || !this.visible) return;
      const stale = performance.now() - this.lastRafHeartbeat > 1800;
      const missingParticles = this.particles.length !== this.targetCount;
      if (!this.ctx) {
        this.ctx = this.canvas.getContext('2d', { alpha: true });
        this.sprites.clear();
      }
      if (stale || missingParticles || !this.running) {
        if (missingParticles) this.initParticles(true);
        this.lastTs = 0;
        this.running = false;
        this.start();
      }
    }, PETAL_CONFIG.watchdogIntervalMs);
  }

  private computeTargetCount(): number {
    return Math.max(PETAL_CONFIG.minCount, this.profile.fallingPetals);
  }

  private isGentleMode(): boolean {
    return this.reducedMotion || this.profile.tier === 'low';
  }

  private createParticle(i: number, spreadY: boolean): FallingParticle {
    const kinds: SpriteKind[] = ['petal', 'petal', 'petal', 'leaf', 'tendril', 'pearl'];
    const size =
      PETAL_CONFIG.minSize +
      Math.random() * (PETAL_CONFIG.maxSize - PETAL_CONFIG.minSize);
    const sizeRatio =
      (size - PETAL_CONFIG.minSize) /
      (PETAL_CONFIG.maxSize - PETAL_CONFIG.minSize);
    const isFar = this.profile.preBlurredSprites && size < 25;
    const baseSpeed =
      PETAL_CONFIG.minSpeed +
      sizeRatio * (PETAL_CONFIG.maxSpeed - PETAL_CONFIG.minSpeed);

    return {
      kind: kinds[i % kinds.length],
      x: Math.random() * Math.max(1, this.vw),
      y: spreadY
        ? Math.random() * Math.max(1, this.vh)
        : -size - Math.random() * 40,
      size,
      speed: isFar ? baseSpeed * 0.78 : baseSpeed,
      swayAmp:
        PETAL_CONFIG.minSway +
        Math.random() * (PETAL_CONFIG.maxSway - PETAL_CONFIG.minSway),
      swayFreq: 0.45 + Math.random() * 0.55,
      swayPhase: Math.random() * Math.PI * 2,
      rot: Math.random() * 360,
      vRot: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 20),
      opacity: Math.max(
        PETAL_CONFIG.minOpacity,
        Math.min(
          PETAL_CONFIG.maxOpacity,
          PETAL_CONFIG.minOpacity + (isFar ? 0.08 : 0.22) + Math.random() * 0.24
        )
      ),
      isFar,
      slot: i,
    };
  }

  private getSprite(kind: SpriteKind, color: string): SpritePair {
    const key = `${kind}:${color}`;
    const existing = this.sprites.get(key);
    if (existing) return existing;
    const sharp = drawSharpSprite(kind, color);
    const blurred = this.profile.preBlurredSprites ? bakeBlurredSprite(sharp) : sharp;
    const pair = { sharp, blurred };
    this.sprites.set(key, pair);
    return pair;
  }

  private initParticles(spreadY: boolean): void {
    this.targetCount = this.computeTargetCount();
    this.particles = [];
    for (let i = 0; i < this.targetCount; i++) {
      this.particles.push(this.createParticle(i, spreadY));
    }
  }

  public getDebugSnapshot(): PetalDebugSnapshot {
    const p0 = this.particles[0];
    return {
      fps: Math.round(this.fps),
      count: this.particles.length,
      tier: this.profile.tier,
      reducedMotion: this.reducedMotion,
      running: this.running,
      canvasSize: `${this.canvas.width}x${this.canvas.height}`,
      lastFrameMs: Number(this.lastFrameMs.toFixed(1)),
      p0x: p0 ? Math.round(p0.x) : 0,
      p0y: p0 ? Math.round(p0.y) : 0,
    };
  }

  public setPaletteBlend(fromIdx: number, toIdx: number, t: number, speedMult: number): void {
    this.fromIdx = Math.max(0, Math.min(this.palettes.length - 1, fromIdx));
    this.toIdx = Math.max(0, Math.min(this.palettes.length - 1, toIdx));
    this.blendT = Math.max(0, Math.min(1, safeNum(t, 0)));
    this.speedMultiplier = Math.max(0.5, Math.min(2.5, safeNum(speedMult, 1)));
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    if (visible) {
      this.lastTs = 0;
      this.start();
    } else {
      this.stop();
    }
  }

  public resize(width: number, height: number): void {
    const vw = Math.max(1, safeNum(width, window.innerWidth || 1));
    const vh = Math.max(1, safeNum(height, window.innerHeight || 1));
    const dpr = Math.min(window.devicePixelRatio || 1, this.profile.dprCap);
    this.vw = vw;
    this.vh = vh;
    this.canvas.width = Math.round(vw * dpr);
    this.canvas.height = Math.round(vh * dpr);
    if (!this.ctx) {
      this.ctx = this.canvas.getContext('2d', { alpha: true });
    }
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.particles.length !== this.targetCount) {
      this.initParticles(true);
    } else {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (!Number.isFinite(p.x) || p.x < -p.size || p.x > vw + p.size) {
          p.x = Math.random() * vw;
        }
        if (!Number.isFinite(p.y) || p.y < -p.size * 2 || p.y > vh + p.size * 2) {
          p.y = Math.random() * vh;
        }
      }
    }
    this.renderFrame(0, performance.now() * 0.001);
  }

  public start(): void {
    if (this.running || !this.visible || document.hidden) return;
    this.running = true;
    this.lastTs = 0;
    this.lastDrawTs = 0;
    this.lastRafHeartbeat = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  public resume(): void {
    this.visible = true;
    this.lastTs = 0;
    this.lastDrawTs = 0;
    if (this.particles.length !== this.targetCount) {
      this.initParticles(true);
    }
    this.start();
  }

  public stop(): void {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = (now: number): void => {
    this.lastRafHeartbeat = now;
    if (!this.running || document.hidden || !this.visible) {
      this.running = false;
      return;
    }

    const minFrameGapMs = this.profile.frameCapFps <= 30 ? 32 : 0;
    if (minFrameGapMs > 0 && this.lastDrawTs && now - this.lastDrawTs < minFrameGapMs) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }

    const rawMs = this.lastTs ? now - this.lastTs : 16.6;
    const frameMs = Math.min(50, Math.max(1, safeNum(rawMs, 16.6)));
    this.lastFrameMs = frameMs;
    if (rawMs > 0) {
      this.fps = this.fps * 0.85 + (1000 / Math.max(1, rawMs)) * 0.15;
    }
    this.lastTs = now;
    this.lastDrawTs = now;

    if (!this.degradedOnce && this.profile.tier !== 'low') {
      this.frameSampleCount += 1;
      this.frameSampleSum += rawMs;
      if (this.frameSampleCount >= PETAL_CONFIG.autoDegradeFrames) {
        const avg = this.frameSampleSum / this.frameSampleCount;
        this.degradedOnce = true;
        if (avg > PETAL_CONFIG.autoDegradeAvgMs) {
          this.profile = stepDownQualityTier(this.profile.tier);
          this.targetCount = this.computeTargetCount();
          if (this.particles.length > this.targetCount) {
            this.particles.length = this.targetCount;
          }
          this.resize(this.vw, this.vh);
        }
      }
    }

    try {
      this.renderFrame(frameMs * 0.001, now * 0.001);
    } catch {
      this.ctx = this.canvas.getContext('2d', { alpha: true });
      this.sprites.clear();
      this.initParticles(true);
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderFrame(dt: number, elapsedSec = 0): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.vw, this.vh);

    const fromPal = this.palettes[this.fromIdx] || ['#5B2A86'];
    const toPal = this.palettes[this.toIdx] || fromPal;
    const isBlending = this.fromIdx !== this.toIdx && this.blendT > 0.01 && this.blendT < 0.99;
    const gentle = this.isGentleMode();
    const effectiveSpeedScale = gentle
      ? PETAL_CONFIG.reducedMotionSpeedScale
      : this.speedMultiplier;

    for (let i = 0; i < this.particles.length; i++) {
      let p = this.particles[i];
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.rot) || !Number.isFinite(p.size)) {
        p = this.createParticle(i, true);
        this.particles[i] = p;
      }

      if (dt > 0) {
        p.y += p.speed * effectiveSpeedScale * dt;
        if (!gentle) {
          p.rot += p.vRot * dt;
        }
        if (p.y > this.vh + p.size || p.x < -p.size * 2 || p.x > this.vw + p.size * 2) {
          this.particles[i] = this.createParticle(i, false);
          p = this.particles[i];
        }
      }

      const drawX = gentle
        ? p.x
        : safeNum(p.x + Math.sin(elapsedSec * p.swayFreq + p.swayPhase) * p.swayAmp, p.x);
      const rotRad = gentle ? 0 : (p.rot * Math.PI) / 180;
      const clampedAlpha = Math.max(
        PETAL_CONFIG.minOpacity,
        Math.min(PETAL_CONFIG.maxOpacity, p.opacity)
      );

      ctx.save();
      ctx.translate(drawX, p.y);
      ctx.rotate(rotRad);

      if (p.kind !== 'petal') {
        const fixedColor = p.kind === 'pearl' ? '#F6F0EC' : '#55733B';
        const pair = this.getSprite(p.kind, fixedColor);
        const img = p.isFar && this.profile.preBlurredSprites ? pair.blurred : pair.sharp;
        ctx.globalAlpha = clampedAlpha;
        ctx.drawImage(img, -p.size / 2, -p.size / 2, p.size, p.size);
      } else if (isBlending) {
        const cFrom = fromPal[p.slot % fromPal.length] || '#D5B8E4';
        const cTo = toPal[p.slot % toPal.length] || cFrom;
        const pairA = this.getSprite('petal', cFrom);
        const pairB = this.getSprite('petal', cTo);
        const imgA = p.isFar && this.profile.preBlurredSprites ? pairA.blurred : pairA.sharp;
        const imgB = p.isFar && this.profile.preBlurredSprites ? pairB.blurred : pairB.sharp;
        ctx.globalAlpha = Math.max(PETAL_CONFIG.minOpacity * 0.6, clampedAlpha * (1 - this.blendT));
        ctx.drawImage(imgA, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.globalAlpha = Math.max(PETAL_CONFIG.minOpacity * 0.6, clampedAlpha * this.blendT);
        ctx.drawImage(imgB, -p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        const activePal = this.blendT >= 0.5 ? toPal : fromPal;
        const color = activePal[p.slot % activePal.length] || '#D5B8E4';
        const pair = this.getSprite('petal', color);
        const img = p.isFar && this.profile.preBlurredSprites ? pair.blurred : pair.sharp;
        ctx.globalAlpha = clampedAlpha;
        ctx.drawImage(img, -p.size / 2, -p.size / 2, p.size, p.size);
      }

      ctx.restore();
    }
  }

  public destroy(): void {
    this.stop();
    if (this.watchdogId) {
      window.clearInterval(this.watchdogId);
      this.watchdogId = 0;
    }
    this.sprites.clear();
    this.particles = [];
  }
}
