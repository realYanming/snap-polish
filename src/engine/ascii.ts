import type { AsciiConfig } from './types';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function hash2D(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothField(x: number, y: number): number {
  return (
    Math.sin(x * 1.4 + Math.cos(y * 1.1) * 0.9) * 0.38 +
    Math.cos(y * 1.6 - Math.sin(x * 0.9) * 0.85) * 0.34 +
    Math.sin((x + y) * 1.15) * 0.28
  );
}

/**
 * Computes normalized intensity [0..1] for a given ASCII pattern at logical coordinate (nx, ny).
 * Deterministic across resize, zoom, and 1x/2x export scales.
 */
function sampleAsciiField(
  pattern: AsciiConfig['pattern'],
  u: number,
  v: number,
  colIdx: number,
  rowIdx: number
): number {
  switch (pattern) {
    case 'topographic': {
      const h = smoothField(u * 2.1, v * 2.1) * 0.5 + 0.5;
      const contour = Math.pow(Math.abs(Math.sin(h * Math.PI * 5.5)), 5);
      const ridge = 1 - Math.abs(Math.sin(h * Math.PI * 5.5));
      return clamp(h * 0.38 + ridge * 0.56 + (1 - contour) * 0.14, 0, 1);
    }
    case 'terminal': {
      const colSeed = hash2D(colIdx, 7);
      const streamPhase = (v * 3.8 + colSeed * 6.28) % 1;
      const trail = Math.pow(clamp(1 - Math.abs(streamPhase - 0.18) * 1.7, 0, 1), 1.6);
      const wave = smoothField(u * 1.5, v * 1.3) * 0.5 + 0.5;
      const cellJitter = hash2D(colIdx, rowIdx) * 0.22;
      return clamp(trail * 0.58 + wave * 0.32 + cellJitter, 0, 1);
    }
    case 'paper': {
      const ribbon1 = Math.exp(-Math.pow((v - Math.sin(u * 2.2) * 0.26) * 2.5, 2));
      const ribbon2 = Math.exp(-Math.pow((v + 0.12 - Math.cos(u * 1.7 + 0.8) * 0.3) * 2.2, 2));
      const ripples = Math.sin((u * 3.4 + v * 2.2) * Math.PI) * 0.18 + 0.18;
      return clamp(Math.max(ribbon1, ribbon2 * 0.85) * 0.72 + ripples * 0.45, 0, 1);
    }
    case 'acid': {
      const diag = Math.sin((u * 2.8 - v * 2.2) * Math.PI + Math.sin(u * 2.4 + v * 2.0) * 1.6);
      const radial = Math.exp(-Math.hypot(u * 0.85, v * 0.85) * 1.15);
      const pulse = Math.pow(diag * 0.5 + 0.5, 1.8);
      return clamp(pulse * 0.68 + radial * 0.36, 0, 1);
    }
    case 'halftone': {
      const d1 = Math.exp(-Math.hypot((u + 0.42) * 0.95, (v + 0.35) * 0.95) * 1.25);
      const d2 = Math.exp(-Math.hypot((u - 0.48) * 0.95, (v - 0.38) * 0.95) * 1.3);
      const sweep = clamp((u * 0.4 + v * 0.3 + 0.5) * 0.55, 0, 1);
      return clamp(d1 * 0.62 + d2 * 0.58 + sweep * 0.34, 0, 1);
    }
  }
}

export interface AsciiRenderParams {
  config: AsciiConfig;
  width: number;
  height: number;
  logicalWidth: number;
  logicalHeight: number;
  zoom: number;
  positionX: number;
  positionY: number;
  /** Optional coordinate offset in pixels when rendering into an overscanned blur buffer */
  offsetX?: number;
  offsetY?: number;
  /** Width & height of the inner (unpadded) viewport in pixels */
  innerWidth?: number;
  innerHeight?: number;
}

/**
 * Draws a crisp vector-level monospace ASCII background field onto a 2D canvas.
 */
export function drawAsciiSurface(
  ctx: CanvasRenderingContext2D,
  params: AsciiRenderParams
): void {
  const {
    config,
    width,
    height,
    logicalWidth,
    logicalHeight,
    zoom,
    positionX,
    positionY,
  } = params;

  const innerW = params.innerWidth ?? width;
  const innerH = params.innerHeight ?? height;
  const offX = params.offsetX ?? 0;
  const offY = params.offsetY ?? 0;

  // 1. Subtle studio backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, config.bgColor);
  grad.addColorStop(1, config.bgColorEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Compute vector cell geometry directly from logical-to-output scale
  const scaleX = innerW / Math.max(1, logicalWidth);
  const scaleY = innerH / Math.max(1, logicalHeight);
  const scale = Math.min(scaleX, scaleY);

  const safeZoom = Math.max(0.5, zoom);
  const cellPx = Math.max(5, config.cellSize * scale);
  const cellW = cellPx * 0.72;
  const cellH = cellPx;
  const fontSize = Math.max(5, cellPx * 0.88);

  const cols = Math.ceil(width / cellW) + 1;
  const rows = Math.ceil(height / cellH) + 1;

  const charset = config.charset;
  const maxCharIdx = charset.length - 1;
  const [lowColor, midColor, peakColor] = config.glyphColors;

  ctx.save();
  ctx.font = `600 ${fontSize.toFixed(2)}px ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Group fill operations by color bucket (3 passes) to minimize fillStyle state changes
  const buckets: [Array<[string, number, number]>, Array<[string, number, number]>, Array<[string, number, number]>] = [
    [],
    [],
    [],
  ];

  const aspect = innerW / Math.max(1, innerH);
  const focusShiftX = (positionX - 0.5) * 1.4;
  const focusShiftY = (positionY - 0.5) * 1.4;

  for (let r = 0; r < rows; r++) {
    const py = r * cellH + cellH * 0.5;
    const ny = (py - offY) / Math.max(1, innerH);
    const v = ((ny - 0.5) / safeZoom) * 2 + focusShiftY;

    for (let c = 0; c < cols; c++) {
      const px = c * cellW + cellW * 0.5;
      const nx = (px - offX) / Math.max(1, innerW);
      const u = ((nx - 0.5) / safeZoom) * 2 * Math.min(1.8, Math.max(0.6, aspect)) + focusShiftX;

      const intensity = sampleAsciiField(config.pattern, u, v, c, r);
      const charIdx = Math.min(maxCharIdx, Math.max(0, Math.floor(intensity * charset.length)));
      const ch = charset[charIdx];
      if (!ch || ch === ' ') continue;

      if (intensity >= 0.74) {
        buckets[2].push([ch, px, py]);
      } else if (intensity >= 0.42) {
        buckets[1].push([ch, px, py]);
      } else {
        buckets[0].push([ch, px, py]);
      }
    }
  }

  const palette = [lowColor, midColor, peakColor];
  for (let b = 0; b < 3; b++) {
    const list = buckets[b];
    if (list.length === 0) continue;
    ctx.fillStyle = palette[b];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      ctx.fillText(item[0], item[1], item[2]);
    }
  }

  ctx.restore();
}
