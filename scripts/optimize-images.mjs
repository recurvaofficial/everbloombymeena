import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const SOURCE_DIR =
  process.env.BOUQUET_SOURCE_DIR ||
  'E:/upscale/4x/upscayl_png_high-fidelity-4x_5x';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, 'public', 'brand', 'bouquets');
const BRAND_DIR = path.join(ROOT_DIR, 'public', 'brand');
const MANIFEST_PUBLIC_PATH = path.join(BRAND_DIR, 'manifest.json');
const MANIFEST_SRC_PATH = path.join(ROOT_DIR, 'src', 'data', 'image-manifest.json');

const WIDTHS = [480, 800, 1200, 1600];
const WEBGL_SIZE = 1024; // power-of-two square texture for WebGL

// Verified visual mapping from the 7 chapters to the uploaded upscaled transparent PNGs
const BOUQUET_MAP = [
  {
    id: 'bouquet-01',
    chapter: '01',
    name: 'The Confession',
    sourceFile: 'bouquet_06_enhanced.png_f06b64c2_2K.png',
  },
  {
    id: 'bouquet-02',
    chapter: '02',
    name: 'The Apology',
    sourceFile: 'bouquet_05_enhanced.png_179ddbc6_2K.png',
  },
  {
    id: 'bouquet-03',
    chapter: '03',
    name: 'The Thank-You',
    sourceFile: 'bouquet_02_enhanced.png_9dcb18c0_2K.png',
  },
  {
    id: 'bouquet-04',
    chapter: '04',
    name: 'The Goodnight',
    sourceFile: 'bouquet_07_enhanced.png_83a429d4_2K.png',
  },
  {
    id: 'bouquet-05',
    chapter: '05',
    name: 'The Congratulations',
    sourceFile: 'bouquet_08_enhanced.png_e80280f9_2K.png',
  },
  {
    id: 'bouquet-06',
    chapter: '06',
    name: 'The Birthday',
    sourceFile: 'bouquet_03_enhanced.png_2a0d2424_2K.png',
  },
  {
    id: 'bouquet-07',
    chapter: '07',
    name: 'The Midnight',
    sourceFile: 'bouquet_04_enhanced.png_dbe6dc61_2K.png',
  },
];

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Computes a vibrant, representative dominant color from opaque pixels,
 * ignoring near-neutral wrapping shadows when more saturated flower colors exist.
 */
async function extractDominantColor(trimmedBuffer) {
  const { data, info } = await sharp(trimmedBuffer)
    .resize({ width: 96, height: 96, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bestScore = -1;
  let bestRgb = [108, 5, 158];
  const buckets = new Map();

  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 180) continue;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const key = `${Math.round(r / 24) * 24},${Math.round(g / 24) * 24},${Math.round(b / 24) * 24}`;
    const entry = buckets.get(key) || { count: 0, rSum: 0, gSum: 0, bSum: 0, satSum: 0 };
    entry.count += 1;
    entry.rSum += r;
    entry.gSum += g;
    entry.bSum += b;
    entry.satSum += sat;
    buckets.set(key, entry);
  }

  for (const entry of buckets.values()) {
    const avgSat = entry.satSum / entry.count;
    // Weight chromatic floral clusters over grey/white wrapping paper
    const score = entry.count * (0.25 + avgSat * 2.2);
    if (score > bestScore) {
      bestScore = score;
      bestRgb = [
        entry.rSum / entry.count,
        entry.gSum / entry.count,
        entry.bSum / entry.count,
      ];
    }
  }

  return rgbToHex(bestRgb[0], bestRgb[1], bestRgb[2]);
}

/**
 * Cleans faint semi-opaque background halo/bleed around transparent cutouts
 * so zero rectangular vignette or haze appears on dark or light chapter grounds.
 */
async function cleanCutoutAlpha(inputBuffer) {
  const { data, info } = await sharp(inputBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 26) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    } else if (a < 210) {
      // Smoothly tighten soft halo tail while preserving natural anti-aliasing
      const norm = (a - 26) / (210 - 26);
      data[i + 3] = Math.round(Math.pow(norm, 1.35) * 210);
    }
  }

  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .trim({ threshold: 16 })
    .png()
    .toBuffer({ resolveWithObject: true });
}

/**
 * Encodes AVIF/WebP at a given width, lowering quality slightly if 800px exceeds 120KB.
 */
async function encodeResponsive(trimmedBuffer, outPath, width, format) {
  let quality = format === 'avif' ? 62 : 82;
  const maxBytes = width === 800 ? 120 * 1024 : Infinity;

  for (let attempt = 0; attempt < 4; attempt++) {
    const pipeline = sharp(trimmedBuffer).resize({
      width,
      withoutEnlargement: true,
    });

    const buf =
      format === 'avif'
        ? await pipeline.avif({ quality, effort: 6 }).toBuffer()
        : await pipeline.webp({ quality, alphaQuality: 100 }).toBuffer();

    if (buf.length <= maxBytes || attempt === 3) {
      await fs.promises.writeFile(outPath, buf);
      return buf.length;
    }
    quality -= 8;
  }
  return 0;
}

/**
 * Creates a transparent stamp PNG and cropped bouquet favicon from the uploaded logo images
 * if they exist in the conversation user-uploaded directory or public/brand/raw.
 */
async function processBrandAssets() {
  const stampCandidates = [
    path.join(BRAND_DIR, 'raw-stamp.jpg'),
    'C:/Users/ayanh/.gemini/antigravity/brain/1dda020b-cdd6-43d6-a157-1b29b86edf11/.user_uploaded/media_1797016575656_ed1ddbf7.jpg',
  ];
  const stampSrc = stampCandidates.find((p) => fs.existsSync(p));
  if (!stampSrc) {
    console.log('No raw stamp JPG found, skipping stamp extraction.');
    return;
  }

  const { data, info } = await sharp(stampSrc)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBg = (idx) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    // Lavender outer backdrop ~ #E7D7F1
    return Math.abs(r - 231) < 28 && Math.abs(g - 215) < 28 && Math.abs(b - 241) < 28;
  };

  const enqueue = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx] || !isBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = Math.floor(idx / w);
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Feather 1px edge next to transparent background
  const stampPngBuf = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim()
    .resize({ width: 512, height: 512, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await fs.promises.writeFile(path.join(BRAND_DIR, 'stamp-icon.png'), stampPngBuf);

  // Crop central hand-drawn bouquet from the stamp for favicon
  const faviconBuf = await sharp(stampSrc)
    .extract({
      left: Math.round(w * 0.24),
      top: Math.round(h * 0.17),
      width: Math.round(w * 0.52),
      height: Math.round(h * 0.68),
    })
    .resize({ width: 128, height: 128, fit: 'contain', background: { r: 231, g: 215, b: 241, alpha: 1 } })
    .png()
    .toBuffer();

  await fs.promises.writeFile(path.join(BRAND_DIR, 'favicon-bouquet.png'), faviconBuf);
  await fs.promises.writeFile(path.join(ROOT_DIR, 'src', 'app', 'icon.png'), faviconBuf);
  console.log('Generated stamp-icon.png and favicon-bouquet.png / src/app/icon.png');
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST_SRC_PATH), { recursive: true });

  await processBrandAssets();

  const manifest = {};

  for (const item of BOUQUET_MAP) {
    const srcPath = path.join(SOURCE_DIR, item.sourceFile);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing source file: ${srcPath}`);
    }

    console.log(`Optimizing ${item.id} (${item.name}) from ${item.sourceFile}...`);

    // 1. Downscale ultra-huge 7560x13440 source & strip any faint alpha halo/bleed
    const preDownscaled = await sharp(srcPath)
      .resize({ width: 2200, height: 2200, fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer();

    const trimmedResult = await cleanCutoutAlpha(preDownscaled);

    const trimmedBuf = trimmedResult.data;
    const { width: origW, height: origH } = trimmedResult.info;

    // 2. Dominant color & 24px blurred placeholder
    const dominantColor = await extractDominantColor(trimmedBuf);
    const placeholderBuf = await sharp(trimmedBuf)
      .resize({ width: 24, fit: 'inside' })
      .blur(1.2)
      .webp({ quality: 55, alphaQuality: 70 })
      .toBuffer();
    const blurDataURL = `data:image/webp;base64,${placeholderBuf.toString('base64')}`;

    // 3. Responsive AVIF (primary) and WebP (fallback)
    const avif = {};
    const webp = {};

    for (const w of WIDTHS) {
      const avifName = `${item.id}-${w}.avif`;
      const webpName = `${item.id}-${w}.webp`;
      const avifBytes = await encodeResponsive(
        trimmedBuf,
        path.join(OUT_DIR, avifName),
        w,
        'avif'
      );
      const webpBytes = await encodeResponsive(
        trimmedBuf,
        path.join(OUT_DIR, webpName),
        w,
        'webp'
      );
      avif[w] = `/brand/bouquets/${avifName}`;
      webp[w] = `/brand/bouquets/${webpName}`;
      if (w === 800) {
        console.log(
          `  800px -> AVIF ${(avifBytes / 1024).toFixed(1)}KB | WebP ${(webpBytes / 1024).toFixed(1)}KB`
        );
      }
    }

    // 4. Square power-of-two texture (1024x1024) for WebGL particle/shatter sampling
    const webglFileName = `${item.id}-webgl.png`;
    await sharp(trimmedBuf)
      .resize({
        width: WEBGL_SIZE,
        height: WEBGL_SIZE,
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png({ compressionLevel: 9, palette: false })
      .toFile(path.join(OUT_DIR, webglFileName));

    manifest[item.id] = {
      id: item.id,
      chapter: item.chapter,
      name: item.name,
      width: origW,
      height: origH,
      aspectRatio: Number((origW / origH).toFixed(4)),
      dominantColor,
      blurDataURL,
      avif,
      webp,
      webglTexture: `/brand/bouquets/${webglFileName}`,
    };
  }

  const json = JSON.stringify(manifest, null, 2);
  await fs.promises.writeFile(MANIFEST_PUBLIC_PATH, json);
  await fs.promises.writeFile(MANIFEST_SRC_PATH, json);
  console.log('Wrote manifest.json to public/brand/manifest.json and src/data/image-manifest.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
