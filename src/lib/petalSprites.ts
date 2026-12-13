/**
 * Shared botanical petal & curly chenille pipe-cleaner sprite renderers
 * used by both the opening loader and the WebGL transition/ambient layers.
 */

export function drawBotanicalPetal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  variant: number,
  color = 'rgba(255,255,255,1)'
) {
  const isTintAtlas = color === 'rgba(255,255,255,1)';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((variant % 4) - 1.5) * 0.14);

  // Soft feathered radial fill (pre-blurred edge falloff)
  const grad = ctx.createRadialGradient(0, -radius * 0.1, radius * 0.08, 0, 0, radius * 0.94);
  if (isTintAtlas) {
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.45, 'rgba(242,238,245,0.92)');
    grad.addColorStop(0.75, 'rgba(220,214,228,0.48)');
    grad.addColorStop(1, 'rgba(210,204,220,0)');
  } else {
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color);
    grad.addColorStop(0.84, `${color}66`);
    grad.addColorStop(1, `${color}00`);
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) {
    // Tapered lily petal
    ctx.moveTo(0, -radius * 0.88);
    ctx.bezierCurveTo(radius * 0.52, -radius * 0.44, radius * 0.48, radius * 0.44, 0, radius * 0.86);
    ctx.bezierCurveTo(-radius * 0.48, radius * 0.44, -radius * 0.52, -radius * 0.44, 0, -radius * 0.88);
  } else if (v === 1) {
    // Soft rounded blossom petal
    ctx.moveTo(0, -radius * 0.72);
    ctx.bezierCurveTo(radius * 0.72, -radius * 0.8, radius * 0.76, radius * 0.4, 0, radius * 0.78);
    ctx.bezierCurveTo(-radius * 0.76, radius * 0.4, -radius * 0.72, -radius * 0.8, 0, -radius * 0.72);
  } else if (v === 2) {
    // Cupped tulip/rose petal
    ctx.moveTo(-radius * 0.05, -radius * 0.78);
    ctx.bezierCurveTo(radius * 0.68, -radius * 0.48, radius * 0.58, radius * 0.52, radius * 0.05, radius * 0.8);
    ctx.bezierCurveTo(-radius * 0.62, radius * 0.48, -radius * 0.6, -radius * 0.56, -radius * 0.05, -radius * 0.78);
  } else {
    // Narrow sunflower ray petal
    ctx.moveTo(0, -radius * 0.92);
    ctx.bezierCurveTo(radius * 0.36, -radius * 0.34, radius * 0.34, radius * 0.48, 0, radius * 0.88);
    ctx.bezierCurveTo(-radius * 0.34, radius * 0.48, -radius * 0.36, -radius * 0.34, 0, -radius * 0.92);
  }
  ctx.closePath();
  ctx.fill();

  // Clip organic botanical veins & fuzzy chenille texture inside the petal silhouette
  ctx.globalCompositeOperation = 'source-atop';

  // Subtle darker base-cup shading so petals read three-dimensionally when tinted
  const cupShade = ctx.createLinearGradient(0, radius * 0.75, 0, -radius * 0.3);
  cupShade.addColorStop(0, 'rgba(65, 45, 85, 0.28)');
  cupShade.addColorStop(0.6, 'rgba(65, 45, 85, 0.05)');
  cupShade.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
  ctx.fillStyle = cupShade;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  // Botanical mid-rib + branching veins (using darker tonal stroke so it shows on tinted white!)
  ctx.strokeStyle = isTintAtlas ? 'rgba(95, 80, 110, 0.34)' : 'rgba(42, 17, 64, 0.24)';
  ctx.lineWidth = Math.max(1.1, radius * 0.048);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, radius * 0.64);
  ctx.quadraticCurveTo(radius * 0.05, 0, 0, -radius * 0.62);
  ctx.stroke();

  ctx.lineWidth = Math.max(0.8, radius * 0.026);
  ctx.strokeStyle = isTintAtlas ? 'rgba(95, 80, 110, 0.22)' : 'rgba(42, 17, 64, 0.16)';
  for (let b = -1; b <= 1; b += 2) {
    ctx.beginPath();
    ctx.moveTo(0, radius * 0.24);
    ctx.quadraticCurveTo(b * radius * 0.18, radius * 0.05, b * radius * 0.28, -radius * 0.18);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.04);
    ctx.quadraticCurveTo(b * radius * 0.14, -radius * 0.22, b * radius * 0.2, -radius * 0.42);
    ctx.stroke();
  }

  // Fine wool/chenille fiber flecks (mixed light & shadow fibers)
  for (let k = 0; k < 34; k++) {
    const rx = Math.sin(k * 12.7 + v) * radius * 0.36;
    const ry = Math.cos(k * 7.3 + v) * radius * 0.54;
    ctx.fillStyle = k % 2 === 0 ? 'rgba(70, 55, 85, 0.18)' : 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(rx, ry, 1.4, 2.4);
  }
  ctx.restore();
}

/**
 * Draws a fuzzy helical chenille pipe-cleaner tendril fragment.
 */
export function drawCurlyChenille(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  length: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  const steps = 64;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (t - 0.5) * length * 0.86 + Math.cos(t * Math.PI * 5.2) * (length * 0.13);
    const y = Math.sin(t * Math.PI * 5.2) * (length * 0.17) + (t - 0.5) * (length * 0.1);
    pts.push({ x, y });
  }

  // Soft fuzzy outer chenille halo
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(225, 225, 225, 0.36)';
  ctx.lineWidth = length * 0.095;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Inner wire-core chenille body with subtle core shading
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = length * 0.048;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  ctx.strokeStyle = 'rgba(90, 90, 90, 0.25)';
  ctx.lineWidth = length * 0.018;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Fine bristly pipe-cleaner fuzz perpendicular to coil
  ctx.strokeStyle = 'rgba(245, 245, 245, 0.56)';
  ctx.lineWidth = 1.15;
  for (let i = 2; i < pts.length - 2; i += 2) {
    const p = pts[i];
    const ang = (i * 2.3) % (Math.PI * 2);
    const r = length * 0.058;
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(ang) * r, p.y - Math.sin(ang) * r);
    ctx.lineTo(p.x + Math.cos(ang) * r, p.y + Math.sin(ang) * r);
    ctx.stroke();
  }

  ctx.restore();
}

export function buildLoaderPetalCanvas(hexColor: string, variant: number): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  drawBotanicalPetal(ctx, size / 2, size / 2, size * 0.42, variant, hexColor);
  return c;
}
