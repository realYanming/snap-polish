import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT_DIR = path.resolve(process.cwd(), 'public/backgrounds');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function sampleGradient(stops, t) {
  const x = clamp(t, 0, 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, c0] = stops[i];
    const [p1, c1] = stops[i + 1];
    if (x >= p0 && x <= p1) {
      const k = (x - p0) / Math.max(1e-6, p1 - p0);
      return [
        lerp(c0[0], c1[0], k),
        lerp(c0[1], c1[1], k),
        lerp(c0[2], c1[2], k),
      ];
    }
  }
  return stops[stops.length - 1][1];
}

function blendColor(dst, src, alpha) {
  const a = clamp(alpha, 0, 1);
  return [
    lerp(dst[0], src[0], a),
    lerp(dst[1], src[1], a),
    lerp(dst[2], src[2], a),
  ];
}

function makeNoise2D(seed) {
  const rng = mulberry32(seed);
  const size = 256;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();

  function sample(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % size) + size) % size;
    const x1 = (x0 + 1) % size;
    const y0 = ((yi % size) + size) % size;
    const y1 = (y0 + 1) % size;
    const n00 = grid[y0 * size + x0];
    const n10 = grid[y0 * size + x1];
    const n01 = grid[y1 * size + x0];
    const n11 = grid[y1 * size + x1];
    return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
  }

  function fbm(x, y, octaves = 4) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let o = 0; o < octaves; o++) {
      val += sample(x * freq, y * freq) * amp;
      norm += amp;
      freq *= 2.02;
      amp *= 0.5;
    }
    return val / norm;
  }

  return { sample, fbm };
}

function makeRidge1D(seed) {
  const noise = makeNoise2D(seed);
  return (x, freq = 3, octaves = 5) => {
    let v = 0;
    let amp = 0.5;
    let f = freq;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = noise.sample(x * f + i * 17.3, i * 31.7);
      v += (1 - Math.abs(n * 2 - 1)) * amp;
      norm += amp;
      f *= 2.05;
      amp *= 0.48;
    }
    return v / norm;
  };
}

function renderBuffer(width, height, pixelFn) {
  const buf = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const ny = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const nx = x / (width - 1);
      const [r, g, b] = pixelFn(nx, ny, x, y);
      const idx = (y * width + x) * 4;
      buf[idx] = clamp(Math.round(r), 0, 255);
      buf[idx + 1] = clamp(Math.round(g), 0, 255);
      buf[idx + 2] = clamp(Math.round(b), 0, 255);
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16));

function ditherPalette(palette, t, x, y, spread = 0.24) {
  const bayer = BAYER_4X4[y & 3][x & 3] - 0.5;
  const scaled = clamp(t + bayer * spread, 0, 1) * (palette.length - 1);
  const idx = clamp(Math.round(scaled), 0, palette.length - 1);
  return palette[idx];
}

async function savePair(category, id, rawBuf, width, height, { pixelated = false } = {}) {
  const dir = path.join(OUT_DIR, category);
  await fs.mkdir(dir, { recursive: true });

  const fullPath = path.join(dir, `${id}.webp`);
  const thumbPath = path.join(dir, `${id}-thumb.webp`);

  const base = sharp(rawBuf, { raw: { width, height, channels: 4 } });

  if (pixelated) {
    await base
      .clone()
      .resize(1920, 1200, { kernel: sharp.kernel.nearest })
      .webp({ lossless: true })
      .toFile(fullPath);

    await base
      .clone()
      .resize(360, 225, { kernel: sharp.kernel.nearest })
      .webp({ lossless: true })
      .toFile(thumbPath);
  } else {
    await base
      .clone()
      .webp({ quality: 88, effort: 5 })
      .toFile(fullPath);

    await base
      .clone()
      .resize(360, 225, { fit: 'cover' })
      .webp({ quality: 82, effort: 5 })
      .toFile(thumbPath);
  }

  const [fullStat, thumbStat] = await Promise.all([fs.stat(fullPath), fs.stat(thumbPath)]);
  console.log(
    `[ok] ${category}/${id}.webp (${Math.round(fullStat.size / 1024)} KB) + thumb (${Math.round(thumbStat.size / 1024)} KB)`
  );
}

// ---------- SCENIC DESKTOP (6) ----------

async function generateScenic() {
  const W = 1920;
  const H = 1200;

  // 1. Alpine Dawn
  {
    const sky = [
      [0.0, hexToRgb('#0e1a30')],
      [0.28, hexToRgb('#1e3759')],
      [0.52, hexToRgb('#596c87')],
      [0.72, hexToRgb('#c88b76')],
      [0.88, hexToRgb('#ecc19b')],
      [1.0, hexToRgb('#f4d8ba')],
    ];
    const cloudNoise = makeNoise2D(101);
    const grain = mulberry32(102);
    const layers = [
      { ridge: makeRidge1D(111), base: 0.56, amp: 0.16, freq: 2.2, color: hexToRgb('#646a82'), haze: 0.42 },
      { ridge: makeRidge1D(112), base: 0.65, amp: 0.17, freq: 2.8, color: hexToRgb('#414c65'), haze: 0.28 },
      { ridge: makeRidge1D(113), base: 0.74, amp: 0.15, freq: 3.3, color: hexToRgb('#273248'), haze: 0.18 },
      { ridge: makeRidge1D(114), base: 0.84, amp: 0.12, freq: 4.1, color: hexToRgb('#151d2e'), haze: 0.08 },
    ];
    const ridgeHeights = layers.map((l) => {
      const arr = new Float32Array(W);
      for (let x = 0; x < W; x++) {
        const nx = x / (W - 1);
        arr[x] = l.base - l.ridge(nx, l.freq, 5) * l.amp;
      }
      return arr;
    });
    const hazeColor = hexToRgb('#e5b492');
    const buf = renderBuffer(W, H, (nx, ny, x) => {
      let col = sampleGradient(sky, ny);
      const sunDist = Math.hypot((nx - 0.68) * 1.4, (ny - 0.66) * 2.1);
      const sunGlow = Math.exp(-sunDist * 2.8) * 0.48;
      col = blendColor(col, hexToRgb('#ffe0b5'), sunGlow);

      const cloudVal = cloudNoise.fbm(nx * 5.5, ny * 11, 4);
      const cloudMask = smoothstep(0.56, 0.82, cloudVal) * smoothstep(0.68, 0.2, ny) * smoothstep(0.02, 0.22, ny);
      col = blendColor(col, hexToRgb('#f5cfb6'), cloudMask * 0.32);

      for (let i = 0; i < layers.length; i++) {
        const h = ridgeHeights[i][x];
        if (ny >= h) {
          const depth = clamp((ny - h) / 0.22, 0, 1);
          const layerMist = smoothstep(0.18, 0, ny - h) * layers[i].haze;
          let mCol = blendColor(layers[i].color, hazeColor, layerMist);
          mCol = blendColor(mCol, hexToRgb('#101624'), depth * 0.28);
          col = mCol;
        }
      }
      const g = (grain() - 0.5) * 4.5;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('scenic', 'alpine-dawn', buf, W, H);
  }

  // 2. Coastal Haze
  {
    const sky = [
      [0.0, hexToRgb('#4f82b5')],
      [0.35, hexToRgb('#86b0d1')],
      [0.62, hexToRgb('#cbdce6')],
      [0.82, hexToRgb('#ead7c6')],
      [1.0, hexToRgb('#f1dfd0')],
    ];
    const sea = [
      [0.0, hexToRgb('#c7c5c8')],
      [0.25, hexToRgb('#8ea7be')],
      [0.65, hexToRgb('#5a7996')],
      [1.0, hexToRgb('#344e69')],
    ];
    const noise = makeNoise2D(201);
    const grain = mulberry32(202);
    const horizon = 0.64;
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col;
      if (ny < horizon) {
        const sy = ny / horizon;
        col = sampleGradient(sky, sy);
        const c1 = noise.fbm(nx * 4.2 + 1.2, sy * 7.5, 5);
        const cloud = smoothstep(0.52, 0.78, c1) * smoothstep(0.95, 0.35, sy) * smoothstep(0.05, 0.3, sy);
        col = blendColor(col, hexToRgb('#fff6ed'), cloud * 0.48);
        const sun = Math.exp(-Math.hypot((nx - 0.35) * 1.5, (sy - 0.92) * 2.5) * 2.4);
        col = blendColor(col, hexToRgb('#ffebd4'), sun * 0.36);
      } else {
        const wy = (ny - horizon) / (1 - horizon);
        col = sampleGradient(sea, wy);
        const ripple = noise.fbm(nx * 14, wy * 55, 3);
        const sunPath = Math.exp(-Math.abs(nx - 0.35) * (6.5 - wy * 3.5)) * (0.28 + 0.32 * smoothstep(0.45, 0.75, ripple));
        col = blendColor(col, hexToRgb('#f7e4d0'), sunPath * (1 - wy * 0.45));
        const mist = smoothstep(0.14, 0, wy);
        col = blendColor(col, hexToRgb('#ead9cb'), mist * 0.55);
      }
      const g = (grain() - 0.5) * 4;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('scenic', 'coastal-haze', buf, W, H);
  }

  // 3. Nordic Fjord
  {
    const sky = [
      [0.0, hexToRgb('#0c141d')],
      [0.32, hexToRgb('#1a2a38')],
      [0.64, hexToRgb('#3b5163')],
      [0.88, hexToRgb('#6f8594')],
      [1.0, hexToRgb('#95a8b3')],
    ];
    const fogNoise = makeNoise2D(301);
    const grain = mulberry32(302);
    const ridgeA = makeRidge1D(311);
    const ridgeB = makeRidge1D(312);
    const ridgeC = makeRidge1D(313);
    const hA = new Float32Array(W);
    const hB = new Float32Array(W);
    const hC = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      const nx = x / (W - 1);
      hA[x] = 0.58 - ridgeA(nx, 2.5, 5) * 0.22;
      hB[x] = 0.67 - ridgeB(nx + 0.3, 3.2, 5) * 0.19;
      hC[x] = 0.73 - ridgeC(nx + 0.7, 3.8, 5) * 0.14;
    }
    const waterline = 0.75;
    const buf = renderBuffer(W, H, (nx, ny, x) => {
      let col = sampleGradient(sky, clamp(ny / waterline, 0, 1));
      if (ny < waterline) {
        if (ny >= hA[x]) {
          col = blendColor(hexToRgb('#354857'), hexToRgb('#8ea2ad'), smoothstep(0.16, 0, ny - hA[x]) * 0.38);
        }
        if (ny >= hB[x]) {
          col = blendColor(hexToRgb('#1e2c38'), hexToRgb('#6b7f8d'), smoothstep(0.12, 0, ny - hB[x]) * 0.34);
        }
        if (ny >= hC[x]) {
          col = blendColor(hexToRgb('#111921'), hexToRgb('#475c6a'), smoothstep(0.08, 0, ny - hC[x]) * 0.26);
        }
        const fogBand = Math.exp(-Math.pow((ny - 0.69) / 0.065, 2)) * (0.35 + 0.4 * fogNoise.fbm(nx * 5, ny * 18, 3));
        col = blendColor(col, hexToRgb('#a6b8c2'), fogBand * 0.45);
      } else {
        const wy = (ny - waterline) / (1 - waterline);
        const mirrorY = waterline - (ny - waterline) * 0.7;
        let refCol = sampleGradient(sky, clamp(mirrorY / waterline, 0, 1));
        if (mirrorY >= hB[x]) refCol = hexToRgb('#1b2732');
        col = blendColor(refCol, hexToRgb('#0d141c'), 0.38 + wy * 0.38);
        const ripple = fogNoise.fbm(nx * 18, wy * 48, 3);
        col = blendColor(col, hexToRgb('#94a9b6'), smoothstep(0.55, 0.85, ripple) * 0.12 * (1 - wy));
      }
      const g = (grain() - 0.5) * 4.5;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('scenic', 'nordic-fjord', buf, W, H);
  }

  // 4. Desert Dusk
  {
    const sky = [
      [0.0, hexToRgb('#1c1933')],
      [0.32, hexToRgb('#473052')],
      [0.62, hexToRgb('#9e575e')],
      [0.86, hexToRgb('#de8f6b')],
      [1.0, hexToRgb('#f3bd8d')],
    ];
    const grain = mulberry32(401);
    const dunes = [
      { y0: 0.56, amp: 0.06, freq: 2.1, phase: 0.4, lit: hexToRgb('#a45f59'), dark: hexToRgb('#59303c') },
      { y0: 0.67, amp: 0.075, freq: 1.7, phase: 2.2, lit: hexToRgb('#bd6c52'), dark: hexToRgb('#673432') },
      { y0: 0.79, amp: 0.08, freq: 1.4, phase: 4.1, lit: hexToRgb('#d28157'), dark: hexToRgb('#4d2524') },
      { y0: 0.91, amp: 0.065, freq: 1.9, phase: 1.1, lit: hexToRgb('#99503d'), dark: hexToRgb('#2f1719') },
    ];
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = sampleGradient(sky, clamp(ny / 0.72, 0, 1));
      const glow = Math.exp(-Math.hypot((nx - 0.72) * 1.4, (ny - 0.52) * 2.2) * 2.5);
      col = blendColor(col, hexToRgb('#ffd8aa'), glow * 0.42);
      for (const d of dunes) {
        const wave = Math.sin(nx * Math.PI * d.freq + d.phase) * 0.65 + Math.sin(nx * Math.PI * d.freq * 2.1 + d.phase * 1.7) * 0.35;
        const slope = Math.cos(nx * Math.PI * d.freq + d.phase);
        const crest = d.y0 - wave * d.amp;
        if (ny >= crest) {
          const litFactor = smoothstep(-0.25, 0.55, slope);
          const shade = blendColor(d.dark, d.lit, litFactor);
          const depth = clamp((ny - crest) / 0.16, 0, 1);
          col = blendColor(shade, d.dark, depth * 0.5);
        }
      }
      const g = (grain() - 0.5) * 5;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('scenic', 'desert-dusk', buf, W, H);
  }

  // 5. Forest Mist
  {
    const sky = [
      [0.0, hexToRgb('#1d3436')],
      [0.35, hexToRgb('#456866')],
      [0.68, hexToRgb('#8ea89f')],
      [1.0, hexToRgb('#d4dfd8')],
    ];
    const mistNoise = makeNoise2D(501);
    const grain = mulberry32(502);
    const layers = [
      { ridge: makeRidge1D(511), base: 0.52, amp: 0.14, freq: 2.3, color: hexToRgb('#587670'), fog: 0.45 },
      { ridge: makeRidge1D(512), base: 0.64, amp: 0.13, freq: 3.1, color: hexToRgb('#35524d'), fog: 0.35 },
      { ridge: makeRidge1D(513), base: 0.76, amp: 0.12, freq: 4.0, color: hexToRgb('#1f3835'), fog: 0.25 },
      { ridge: makeRidge1D(514), base: 0.88, amp: 0.11, freq: 4.9, color: hexToRgb('#10201f'), fog: 0.12 },
    ];
    const heights = layers.map((l) => {
      const arr = new Float32Array(W);
      for (let x = 0; x < W; x++) {
        const nx = x / (W - 1);
        const treeTeeth = Math.sin(nx * 240 + l.freq * 9) * 0.004 + Math.sin(nx * 510) * 0.002;
        arr[x] = l.base - l.ridge(nx, l.freq, 4) * l.amp + treeTeeth;
      }
      return arr;
    });
    const mistColor = hexToRgb('#c9d8d0');
    const buf = renderBuffer(W, H, (nx, ny, x) => {
      let col = sampleGradient(sky, clamp(ny / 0.78, 0, 1));
      const ray = Math.exp(-Math.pow((nx * 0.9 - ny * 0.45 - 0.18) / 0.22, 2)) * smoothstep(0.9, 0.1, ny);
      col = blendColor(col, hexToRgb('#eef5ec'), ray * 0.22);
      for (let i = 0; i < layers.length; i++) {
        const h = heights[i][x];
        if (ny >= h) {
          const valleyFog = smoothstep(0.16, 0, ny - h) * layers[i].fog;
          const patch = mistNoise.fbm(nx * 6 + i * 2, ny * 12, 3);
          col = blendColor(layers[i].color, mistColor, valleyFog * (0.65 + 0.55 * patch));
        }
      }
      const g = (grain() - 0.5) * 4.5;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('scenic', 'forest-mist', buf, W, H);
  }

  // 6. Cobalt Sky
  {
    const sky = [
      [0.0, hexToRgb('#12367c')],
      [0.35, hexToRgb('#245bb4')],
      [0.68, hexToRgb('#679de0')],
      [0.9, hexToRgb('#bed8f4')],
      [1.0, hexToRgb('#e2edf8')],
    ];
    const noise = makeNoise2D(601);
    const grain = mulberry32(602);
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = sampleGradient(sky, ny);
      const n1 = noise.fbm(nx * 3.6, ny * 6.5, 5);
      const n2 = noise.fbm(nx * 7.2 + 3.1, ny * 13.5 + 1.4, 4);
      const strata = smoothstep(0.47, 0.76, n1 * 0.7 + n2 * 0.3) * smoothstep(0.08, 0.45, ny) * smoothstep(0.98, 0.62, ny);
      const warmEdge = smoothstep(0.58, 0.85, n1) * smoothstep(0.5, 0.95, nx);
      const cloudCol = blendColor(hexToRgb('#eef5fc'), hexToRgb('#fff1df'), warmEdge * 0.5);
      col = blendColor(col, cloudCol, strata * 0.58);
      const g = (grain() - 0.5) * 3.5;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('scenic', 'cobalt-sky', buf, W, H);
  }
}

// ---------- EDITORIAL TEXTURE (5) ----------

async function generateEditorial() {
  const W = 1600;
  const H = 1200;

  // 7. Warm Rag Paper
  {
    const fiber = makeNoise2D(701);
    const macro = makeNoise2D(702);
    const rng = mulberry32(703);
    const baseTop = hexToRgb('#eee8de');
    const baseBot = hexToRgb('#ddd4c5');
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = blendColor(baseTop, baseBot, ny * 0.7 + nx * 0.3);
      const cloud = macro.fbm(nx * 4.5, ny * 4.5, 4) - 0.5;
      const tooth = fiber.fbm(nx * 55, ny * 55, 3) - 0.5;
      const streak = fiber.sample(nx * 120, ny * 14) - 0.5;
      const vignette = Math.hypot((nx - 0.5) * 1.15, (ny - 0.5) * 1.15);
      const vig = smoothstep(0.35, 0.95, vignette) * 18;
      const speck = rng() > 0.9965 ? -22 : (rng() - 0.5) * 7;
      const delta = cloud * 12 + tooth * 14 + streak * 5 + speck - vig;
      return [col[0] + delta, col[1] + delta * 0.97, col[2] + delta * 0.92];
    });
    await savePair('editorial', 'warm-paper', buf, W, H);
  }

  // 8. Charcoal Film Grain
  {
    const macro = makeNoise2D(801);
    const rng = mulberry32(802);
    const buf = renderBuffer(W, H, (nx, ny) => {
      const dist = Math.hypot((nx - 0.28) * 1.15, (ny - 0.22) * 1.15);
      const light = Math.exp(-dist * 1.85);
      let col = blendColor(hexToRgb('#131417'), hexToRgb('#2d3139'), light);
      const wash = (macro.fbm(nx * 5, ny * 5, 4) - 0.5) * 10;
      const grain = (rng() + rng() - 1) * 9.5;
      return [col[0] + wash + grain, col[1] + wash + grain, col[2] + wash + grain * 1.04];
    });
    await savePair('editorial', 'charcoal-grain', buf, W, H);
  }

  // 9. Risograph Sand
  {
    const macro = makeNoise2D(901);
    const rng = mulberry32(902);
    const paper = hexToRgb('#e5dccd');
    const clay = hexToRgb('#cfa589');
    const sage = hexToRgb('#8fa397');
    const buf = renderBuffer(W, H, (nx, ny, x, y) => {
      let col = [...paper];
      const b1 = Math.exp(-Math.hypot((nx - 0.22) * 1.2, (ny - 0.25) * 1.2) * 2.1);
      const b2 = Math.exp(-Math.hypot((nx - 0.8) * 1.1, (ny - 0.78) * 1.2) * 2.0);
      col = blendColor(col, clay, b1 * 0.42);
      col = blendColor(col, sage, b2 * 0.36);

      // Subtle halftone dot screen
      const gx = (x % 6) - 2.5;
      const gy = (y % 6) - 2.5;
      const dotDist = Math.hypot(gx, gy);
      const dot = smoothstep(1.9, 1.1, dotDist) * 0.045;
      col = blendColor(col, hexToRgb('#3d3832'), dot);

      const tooth = (macro.fbm(nx * 36, ny * 36, 3) - 0.5) * 9 + (rng() - 0.5) * 8;
      return [col[0] + tooth, col[1] + tooth * 0.96, col[2] + tooth * 0.92];
    });
    await savePair('editorial', 'risograph-sand', buf, W, H);
  }

  // 10. Brushed Linen Weave
  {
    const macro = makeNoise2D(1001);
    const rng = mulberry32(1002);
    const top = hexToRgb('#cfc9be');
    const bot = hexToRgb('#b6afa3');
    const buf = renderBuffer(W, H, (nx, ny, x, y) => {
      let col = blendColor(top, bot, ny * 0.65 + nx * 0.35);
      const warp = Math.sin(x * 1.55) * 3.8;
      const weft = Math.sin(y * 1.55) * 3.8;
      const cross = ((x + y) & 3) === 0 ? 2.5 : -1.5;
      const slub = (macro.fbm(nx * 24, ny * 4, 2) - 0.5) * 8 + (macro.fbm(nx * 4, ny * 24, 2) - 0.5) * 8;
      const vig = smoothstep(0.35, 0.98, Math.hypot((nx - 0.5) * 1.2, (ny - 0.5) * 1.2)) * 16;
      const g = (rng() - 0.5) * 5;
      const d = warp + weft + cross + slub + g - vig;
      return [col[0] + d, col[1] + d * 0.98, col[2] + d * 0.95];
    });
    await savePair('editorial', 'linen-weave', buf, W, H);
  }

  // 11. Matte Slate Plaster
  {
    const plaster = makeNoise2D(1101);
    const fine = makeNoise2D(1102);
    const rng = mulberry32(1103);
    const buf = renderBuffer(W, H, (nx, ny) => {
      const dist = Math.hypot((nx - 0.65) * 1.1, (ny - 0.3) * 1.1);
      let col = blendColor(hexToRgb('#1b2029'), hexToRgb('#303846'), Math.exp(-dist * 1.5));
      const cloud = (plaster.fbm(nx * 6, ny * 5, 5) - 0.5) * 20;
      const mineral = (fine.fbm(nx * 42, ny * 42, 3) - 0.5) * 10 + (rng() - 0.5) * 6;
      return [col[0] + cloud + mineral, col[1] + cloud + mineral, col[2] + cloud * 1.06 + mineral];
    });
    await savePair('editorial', 'slate-mesh', buf, W, H);
  }
}

// ---------- PIXEL LANDSCAPE (5) ----------

async function generatePixel() {
  const W = 240;
  const H = 150;

  // 12. Pixel Meadow
  {
    const skyPal = ['#265c96', '#3d7ec0', '#63a6de', '#98ccf0', '#cfe9f7'].map(hexToRgb);
    const cloudPal = ['#dcecf6', '#f2f8fc', '#ffffff'].map(hexToRgb);
    const hill1 = hexToRgb('#4f8f59');
    const hill1Dark = hexToRgb('#3d7548');
    const hill2 = hexToRgb('#326341');
    const hill3 = hexToRgb('#1f4431');
    const noise = makeNoise2D(1201);
    const rng = mulberry32(1202);
    const buf = renderBuffer(W, H, (nx, ny, x, y) => {
      let col = ditherPalette(skyPal, clamp(ny / 0.68, 0, 1), x, y, 0.26);

      // Pixel cumulus clouds
      if (ny > 0.14 && ny < 0.55) {
        const cn = noise.fbm(nx * 5.2 + 0.5, ny * 8.5, 3);
        const cm = cn - Math.abs(ny - 0.34) * 0.9;
        if (cm > 0.42) {
          col = ditherPalette(cloudPal, clamp((cm - 0.42) / 0.26, 0, 1), x, y, 0.25);
        }
      }

      const h1 = 0.62 + Math.sin(nx * 4.5 + 0.6) * 0.055 + Math.cos(nx * 9.5) * 0.018;
      const h2 = 0.72 + Math.sin(nx * 3.7 + 2.4) * 0.065;
      const h3 = 0.83 + Math.sin(nx * 5.1 + 4.0) * 0.05;

      if (ny >= h1) {
        const d = clamp((ny - h1) / 0.14, 0, 1);
        col = ditherPalette([hill1, hill1Dark], d, x, y, 0.35);
      }
      if (ny >= h2) {
        const d = clamp((ny - h2) / 0.14, 0, 1);
        col = ditherPalette([hill2, hill3], d, x, y, 0.32);
      }
      if (ny >= h3) {
        col = hill3;
        if (rng() > 0.985) col = hexToRgb('#e7d26c');
      }
      return col;
    });
    await savePair('pixel', 'pixel-meadow', buf, W, H, { pixelated: true });
  }

  // 13. Pixel Sunset City
  {
    const skyPal = ['#1d1838', '#3e2454', '#7a355b', '#ba4e57', '#e57b52', '#f7b665'].map(hexToRgb);
    const rng = mulberry32(1301);
    const b1 = new Int32Array(W);
    const b2 = new Int32Array(W);
    for (let x = 0; x < W; ) {
      const w = 6 + Math.floor(rng() * 11);
      const h = 14 + Math.floor(rng() * 34);
      for (let k = x; k < Math.min(W, x + w); k++) b1[k] = h;
      x += w;
    }
    for (let x = 0; x < W; ) {
      const w = 8 + Math.floor(rng() * 14);
      const h = 10 + Math.floor(rng() * 24);
      for (let k = x; k < Math.min(W, x + w); k++) b2[k] = h;
      x += w;
    }
    const waterY = Math.round(H * 0.78);
    const buf = renderBuffer(W, H, (nx, ny, x, y) => {
      if (y < waterY) {
        let col = ditherPalette(skyPal, clamp(y / waterY, 0, 1), x, y, 0.25);
        // Sun disc
        const sunDist = Math.hypot(x - W * 0.62, y - waterY * 0.84);
        if (sunDist < 22) {
          col = sunDist < 17 ? hexToRgb('#ffe59e') : hexToRgb('#f9bd6a');
        }
        // Far skyline
        if (y >= waterY - b1[x]) {
          col = hexToRgb('#2d1f3e');
        }
        // Near skyline with tiny lit windows
        if (y >= waterY - b2[x]) {
          col = hexToRgb('#171226');
          if (y > waterY - b2[x] + 2 && x % 3 === 1 && y % 4 === 1) {
            const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
            if ((hash % 7) < 2) col = hexToRgb('#f4c06d');
          }
        }
        return col;
      } else {
        const wy = (y - waterY) / (H - waterY);
        const waterPal = ['#5c324e', '#341e3d', '#1c152e', '#110d1f'].map(hexToRgb);
        let col = ditherPalette(waterPal, wy, x, y, 0.3);
        const sunColumn = Math.abs(x - W * 0.62) < 22 * (1 - wy * 0.45);
        if (sunColumn && (y % 2 === 0)) {
          const jitter = Math.sin(y * 1.9 + x * 0.4);
          if (jitter > -0.2) col = hexToRgb('#f5b462');
        }
        return col;
      }
    });
    await savePair('pixel', 'pixel-sunset-city', buf, W, H, { pixelated: true });
  }

  // 14. Pixel Pine Lake
  {
    const skyPal = ['#0f2030', '#1d394c', '#335a6c', '#618996', '#a4bec2'].map(hexToRgb);
    const ridge = makeRidge1D(1401);
    const mHeight = new Int32Array(W);
    const treeHeight = new Int32Array(W);
    const shoreY = Math.round(H * 0.68);
    for (let x = 0; x < W; x++) {
      mHeight[x] = Math.round(shoreY - 12 - ridge(x / W, 2.8, 4) * 44);
      const tree = Math.abs(Math.sin(x * 0.65)) * 7 + Math.abs(Math.cos(x * 1.45)) * 5;
      treeHeight[x] = Math.round(shoreY - 4 - tree);
    }
    const buf = renderBuffer(W, H, (_nx, _ny, x, y) => {
      if (y < shoreY) {
        let col = ditherPalette(skyPal, clamp(y / shoreY, 0, 1), x, y, 0.26);
        if (y >= mHeight[x]) {
          col = ditherPalette([hexToRgb('#2d4b59'), hexToRgb('#1e3541')], clamp((y - mHeight[x]) / 30, 0, 1), x, y, 0.25);
        }
        if (y >= treeHeight[x]) {
          col = hexToRgb('#0f1f26');
        }
        return col;
      } else {
        const wy = (y - shoreY) / (H - shoreY);
        const mirrorY = Math.max(0, Math.round(shoreY - (y - shoreY) * 0.85));
        let col;
        if (mirrorY >= treeHeight[x]) {
          col = hexToRgb('#0b171d');
        } else if (mirrorY >= mHeight[x]) {
          col = hexToRgb('#182c36');
        } else {
          col = ditherPalette(skyPal.slice(0, 4), clamp(mirrorY / shoreY, 0, 1), x, y, 0.28);
        }
        if (y % 3 === 0 && ((x + y * 3) % 11 === 0)) {
          col = blendColor(col, hexToRgb('#8db0b7'), 0.4 * (1 - wy));
        }
        return blendColor(col, hexToRgb('#0a151c'), 0.25 + wy * 0.3);
      }
    });
    await savePair('pixel', 'pixel-pine-lake', buf, W, H, { pixelated: true });
  }

  // 15. Pixel Starlight
  {
    const skyPal = ['#090d1f', '#101833', '#1a274c', '#243a61'].map(hexToRgb);
    const auroraPal = ['#1a274c', '#1e5b68', '#339e8c', '#74d6b5'].map(hexToRgb);
    const rng = mulberry32(1501);
    const stars = [];
    for (let i = 0; i < 65; i++) {
      stars.push({
        x: Math.floor(rng() * W),
        y: Math.floor(rng() * (H * 0.68)),
        big: rng() > 0.86,
      });
    }
    const starMap = new Map();
    for (const s of stars) {
      starMap.set(`${s.x},${s.y}`, '#eef6ff');
      if (s.big) {
        starMap.set(`${s.x - 1},${s.y}`, '#8faad4');
        starMap.set(`${s.x + 1},${s.y}`, '#8faad4');
        starMap.set(`${s.x},${s.y - 1}`, '#8faad4');
        starMap.set(`${s.x},${s.y + 1}`, '#8faad4');
      }
    }
    const buf = renderBuffer(W, H, (nx, ny, x, y) => {
      let col = ditherPalette(skyPal, clamp(ny / 0.82, 0, 1), x, y, 0.28);

      // Subtle aurora band
      const ribbonCenter = 0.34 + Math.sin(nx * 5.2 + 0.5) * 0.08;
      const distRibbon = Math.abs(ny - ribbonCenter);
      if (distRibbon < 0.16) {
        const strength = (1 - distRibbon / 0.16) * (0.45 + 0.55 * Math.sin(nx * 9.5 + 1.2) ** 2);
        if (strength > 0.2) {
          col = ditherPalette(auroraPal, clamp(strength, 0, 1), x, y, 0.3);
        }
      }

      // Crescent moon
      const m1 = Math.hypot(x - 186, y - 34);
      const m2 = Math.hypot(x - 191, y - 31);
      if (m1 < 10.5 && m2 > 9.2) {
        col = hexToRgb('#f5ecc9');
      }

      const st = starMap.get(`${x},${y}`);
      if (st && ny < 0.72) col = hexToRgb(st);

      const h1 = 0.76 + Math.sin(nx * 4.2 + 1.0) * 0.05;
      const h2 = 0.85 + Math.cos(nx * 3.1 + 0.4) * 0.04;
      if (ny >= h1) col = hexToRgb('#121a2d');
      if (ny >= h2) col = hexToRgb('#090d19');
      return col;
    });
    await savePair('pixel', 'pixel-starlight', buf, W, H, { pixelated: true });
  }

  // 16. Pixel Desert Moon
  {
    const skyPal = ['#161429', '#2b1e40', '#502d54', '#86485d', '#bd6f62'].map(hexToRgb);
    const rng = mulberry32(1601);
    const stars = new Set();
    for (let i = 0; i < 42; i++) {
      stars.add(`${Math.floor(rng() * W)},${Math.floor(rng() * (H * 0.5))}`);
    }
    const buf = renderBuffer(W, H, (nx, ny, x, y) => {
      let col = ditherPalette(skyPal, clamp(ny / 0.68, 0, 1), x, y, 0.26);
      if (stars.has(`${x},${y}`)) col = hexToRgb('#f4e6d8');

      const moonD = Math.hypot(x - 62, y - 38);
      if (moonD < 14) {
        col = ditherPalette([hexToRgb('#e9cfa8'), hexToRgb('#f8ead0')], clamp(1 - moonD / 14, 0, 1), x, y, 0.25);
      }

      const d1 = 0.62 + Math.sin(nx * 4.0 + 0.5) * 0.055;
      const d2 = 0.74 + Math.sin(nx * 3.2 + 2.7) * 0.06;
      const d3 = 0.85 + Math.sin(nx * 5.0 + 4.3) * 0.045;
      if (ny >= d1) col = ditherPalette([hexToRgb('#9d594e'), hexToRgb('#6d383b')], clamp((ny - d1) / 0.14, 0, 1), x, y, 0.3);
      if (ny >= d2) col = ditherPalette([hexToRgb('#783e3b'), hexToRgb('#4a242b')], clamp((ny - d2) / 0.14, 0, 1), x, y, 0.3);
      if (ny >= d3) col = hexToRgb('#2a151e');
      return col;
    });
    await savePair('pixel', 'pixel-desert-moon', buf, W, H, { pixelated: true });
  }
}

// ---------- MACOS DESKTOP WALLPAPERS (5) ----------

async function generateMacOS() {
  const W = 1920;
  const H = 1200;

  // 17. Sequoia Twilight (Deep alpine pine & luminous twilight sky canopy with warm horizon glow)
  {
    const noise = makeNoise2D(1701);
    const grain = mulberry32(1702);
    const ridge1 = makeRidge1D(1711);
    const ridge2 = makeRidge1D(1712);
    const h1 = new Float32Array(W);
    const h2 = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      const nx = x / (W - 1);
      h1[x] = 0.64 - ridge1(nx, 2.1, 4) * 0.14 - Math.sin(nx * Math.PI) * 0.04;
      h2[x] = 0.77 - ridge2(nx + 0.4, 2.7, 5) * 0.12;
    }
    const sky = [
      [0.0, hexToRgb('#091322')],
      [0.28, hexToRgb('#122a44')],
      [0.54, hexToRgb('#244f69')],
      [0.76, hexToRgb('#7a6c79')],
      [0.92, hexToRgb('#d8936e')],
      [1.0, hexToRgb('#f0ba86')],
    ];
    const buf = renderBuffer(W, H, (nx, ny, x) => {
      let col = sampleGradient(sky, clamp(ny / 0.85, 0, 1));
      // Warm dusk sun radiance on right-center horizon
      const sunGlow = Math.exp(-Math.hypot((nx - 0.62) * 1.35, (ny - 0.62) * 2.0) * 2.3);
      col = blendColor(col, hexToRgb('#ffd39e'), sunGlow * 0.52);

      // Soft twilight silk bands
      const wave = Math.sin(nx * 3.8 + ny * 2.4 + noise.fbm(nx * 2.4, ny * 2.4, 3) * 2.2);
      const band = smoothstep(0.15, 0.95, wave * 0.5 + 0.5) * smoothstep(0.75, 0.1, ny);
      col = blendColor(col, hexToRgb('#4f89a6'), band * 0.22);

      if (ny >= h1[x]) {
        const d = clamp((ny - h1[x]) / 0.2, 0, 1);
        const mist = smoothstep(0.14, 0, ny - h1[x]) * 0.42;
        col = blendColor(hexToRgb('#1b333a'), hexToRgb('#d99f7c'), mist);
        col = blendColor(col, hexToRgb('#0c1b21'), d * 0.45);
      }
      if (ny >= h2[x]) {
        const d = clamp((ny - h2[x]) / 0.16, 0, 1);
        const rim = smoothstep(0.035, 0, ny - h2[x]) * 0.25;
        col = blendColor(hexToRgb('#0c1b1d'), hexToRgb('#487170'), rim);
        col = blendColor(col, hexToRgb('#071012'), d * 0.5);
      }
      const g = (grain() - 0.5) * 4;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('macos', 'sequoia-twilight', buf, W, H);
  }

  // 18. Sonoma Silk (Sculpted flowing silk hills & ribbons in teal, azure, rose, and warm gold)
  {
    const noise = makeNoise2D(1801);
    const grain = mulberry32(1802);
    const ribbons = [
      { y0: 0.18, amp: 0.11, freq: 1.5, phase: 0.3, top: hexToRgb('#114b6e'), bot: hexToRgb('#1c7999'), spec: hexToRgb('#6bd3e8') },
      { y0: 0.36, amp: 0.13, freq: 1.8, phase: 1.8, top: hexToRgb('#1d637d'), bot: hexToRgb('#2a9196'), spec: hexToRgb('#9ae3d2') },
      { y0: 0.54, amp: 0.12, freq: 1.6, phase: 3.3, top: hexToRgb('#6a3f75'), bot: hexToRgb('#c96177'), spec: hexToRgb('#f7b59e') },
      { y0: 0.72, amp: 0.11, freq: 1.9, phase: 4.9, top: hexToRgb('#9c445c'), bot: hexToRgb('#e08a60'), spec: hexToRgb('#ffe0a8') },
      { y0: 0.88, amp: 0.09, freq: 1.4, phase: 0.9, top: hexToRgb('#27325c'), bot: hexToRgb('#141c38'), spec: hexToRgb('#6080c4') },
    ];
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = blendColor(hexToRgb('#0c2847'), hexToRgb('#154b70'), ny);
      const warp = (noise.fbm(nx * 2.2, ny * 2.2, 3) - 0.5) * 0.08;
      for (const r of ribbons) {
        const curve =
          r.y0 +
          Math.sin(nx * Math.PI * r.freq + r.phase) * r.amp +
          Math.cos(nx * Math.PI * r.freq * 0.5 - r.phase) * (r.amp * 0.38) +
          warp;
        if (ny >= curve) {
          const dist = ny - curve;
          const t = smoothstep(0, 0.24, dist);
          let c = blendColor(r.top, r.bot, t);
          // Crisp satin specular edge right along the silk fold
          const rim = Math.exp(-dist * 26) * (0.45 + 0.35 * Math.sin(nx * 4 + r.phase));
          c = blendColor(c, r.spec, clamp(rim, 0, 0.72));
          // Soft ambient shadow cast under fold
          const shadow = smoothstep(0.08, 0.32, dist) * 0.16;
          c = blendColor(c, hexToRgb('#080d1a'), shadow);
          col = c;
        }
      }
      const g = (grain() - 0.5) * 3.8;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('macos', 'sonoma-silk', buf, W, H);
  }

  // 19. Ventura Warm Arc (Luminous warm amber/coral sculptural arcs floating on deep studio blue)
  {
    const grain = mulberry32(1901);
    const bgStops = [
      [0.0, hexToRgb('#0c204a')],
      [0.45, hexToRgb('#164085')],
      [1.0, hexToRgb('#0a1938')],
    ];
    const arcs = [
      { cx: 0.52, cy: 0.88, rx: 0.68, ry: 0.64, inner: 0.58, c1: hexToRgb('#d95736'), c2: hexToRgb('#f5a442'), glow: 0.55 },
      { cx: 0.46, cy: 0.96, rx: 0.56, ry: 0.56, inner: 0.42, c1: hexToRgb('#e86b35'), c2: hexToRgb('#ffd269'), glow: 0.65 },
      { cx: 0.58, cy: 1.04, rx: 0.48, ry: 0.46, inner: 0.24, c1: hexToRgb('#b53348'), c2: hexToRgb('#f28b49'), glow: 0.5 },
    ];
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = sampleGradient(bgStops, ny * 0.7 + nx * 0.3);
      // Warm atmospheric backlight
      const backGlow = Math.exp(-Math.hypot((nx - 0.5) * 1.15, (ny - 0.62) * 1.35) * 2.2);
      col = blendColor(col, hexToRgb('#ff9e4f'), backGlow * 0.45);

      for (const a of arcs) {
        const dx = (nx - a.cx) / a.rx;
        const dy = (ny - a.cy) / a.ry;
        const d = Math.hypot(dx, dy);
        if (d < 1.0 && d > a.inner) {
          const bandT = (d - a.inner) / (1.0 - a.inner);
          const shade = blendColor(a.c1, a.c2, smoothstep(0.05, 0.92, bandT));
          const edgeAlpha =
            smoothstep(a.inner, a.inner + 0.035, d) *
            smoothstep(1.0, 0.965, d);
          const highlight = Math.exp(-Math.pow((bandT - 0.84) / 0.14, 2)) * a.glow;
          const lit = blendColor(shade, hexToRgb('#fff3c4'), highlight);
          col = blendColor(col, lit, edgeAlpha * 0.92);
        }
      }
      const g = (grain() - 0.5) * 3.8;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('macos', 'ventura-arc', buf, W, H);
  }

  // 20. Monterey Night Ribbon (Sweeping velvet violet, magenta & deep indigo waves on obsidian)
  {
    const noise = makeNoise2D(2001);
    const grain = mulberry32(2002);
    const waves = [
      { y0: 0.24, amp: 0.14, freq: 1.35, phase: 0.5, dark: hexToRgb('#1a0c38'), mid: hexToRgb('#4f1d7a'), lit: hexToRgb('#b65ef2') },
      { y0: 0.44, amp: 0.16, freq: 1.55, phase: 2.1, dark: hexToRgb('#240d45'), mid: hexToRgb('#8a2682'), lit: hexToRgb('#f06bc2') },
      { y0: 0.64, amp: 0.15, freq: 1.45, phase: 3.9, dark: hexToRgb('#180a33'), mid: hexToRgb('#5f1f87'), lit: hexToRgb('#d86cf0') },
      { y0: 0.82, amp: 0.12, freq: 1.65, phase: 5.4, dark: hexToRgb('#0b071c'), mid: hexToRgb('#2d1354'), lit: hexToRgb('#7e46c4') },
    ];
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = blendColor(hexToRgb('#070512'), hexToRgb('#160b2e'), ny);
      const drift = (noise.fbm(nx * 2.0, ny * 2.0, 3) - 0.5) * 0.06;
      for (const w of waves) {
        const yEdge =
          w.y0 +
          Math.sin(nx * Math.PI * w.freq + w.phase) * w.amp +
          Math.cos(nx * Math.PI * 0.8 + w.phase * 0.6) * (w.amp * 0.3) +
          drift;
        if (ny >= yEdge) {
          const d = ny - yEdge;
          let c = blendColor(w.mid, w.dark, smoothstep(0.02, 0.26, d));
          const crest = Math.exp(-d * 22) * (0.5 + 0.5 * Math.sin(nx * 3.1 + w.phase));
          c = blendColor(c, w.lit, clamp(crest * 0.85, 0, 0.85));
          col = c;
        } else {
          // Soft violet glow spilling just above the ribbon crest
          const glow = Math.exp(-(yEdge - ny) * 16) * 0.22;
          col = blendColor(col, w.lit, glow);
        }
      }
      const g = (grain() - 0.5) * 4;
      return [col[0] + g, col[1] + g, col[2] + g];
    });
    await savePair('macos', 'monterey-ribbon', buf, W, H);
  }

  // 21. Titanium Flow (MacBook Pro anodized brushed titanium & warm specular sweeps)
  {
    const noise = makeNoise2D(2101);
    const grain = mulberry32(2102);
    const buf = renderBuffer(W, H, (nx, ny) => {
      let col = blendColor(hexToRgb('#0c0d10'), hexToRgb('#1a1c21'), ny * 0.6 + nx * 0.4);

      // Two intersecting sculpted metallic light arcs
      const c1 = Math.abs(ny - (0.48 + Math.sin(nx * 2.9 - 0.5) * 0.22));
      const c2 = Math.abs(ny - (0.58 - Math.cos(nx * 2.4 + 0.7) * 0.2));

      const beam1 = Math.exp(-c1 * 7.5);
      const beam2 = Math.exp(-c2 * 9.0);
      const sharp1 = Math.exp(-c1 * 34);
      const sharp2 = Math.exp(-c2 * 38);

      col = blendColor(col, hexToRgb('#595c64'), beam1 * 0.58);
      col = blendColor(col, hexToRgb('#8a857c'), beam2 * 0.48);
      col = blendColor(col, hexToRgb('#d8d5ce'), clamp(sharp1 * 0.52 + sharp2 * 0.45, 0, 0.75));

      // Subtle cool studio highlight on upper left & warm tungsten on lower right
      const cool = Math.exp(-Math.hypot((nx - 0.22) * 1.2, (ny - 0.25) * 1.2) * 2.4);
      const warm = Math.exp(-Math.hypot((nx - 0.8) * 1.2, (ny - 0.75) * 1.2) * 2.4);
      col = blendColor(col, hexToRgb('#94a3b8'), cool * 0.14);
      col = blendColor(col, hexToRgb('#c2b59b'), warm * 0.16);

      // Micro anodized brushed-metal grain
      const brush = (noise.sample(nx * 90, ny * 6) - 0.5) * 5 + (grain() - 0.5) * 4.5;
      return [col[0] + brush, col[1] + brush, col[2] + brush];
    });
    await savePair('macos', 'titanium-flow', buf, W, H);
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await generateScenic();
  await generateEditorial();
  await generatePixel();
  await generateMacOS();
  console.log('Done generating 21 same-origin background pairs (42 WebP files).');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
