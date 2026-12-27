import type { CanvasMetrics, CanvasRatioId, SceneState } from './types';

// Safari enforces ~16.7M pixel limit per 2D canvas; keep safely under it.
export const MAX_CANVAS_PIXELS = 16_000_000;
export const MAX_CANVAS_EDGE = 4096;

const PRESET_LOGICAL_SIZES: Record<Exclude<CanvasRatioId, 'auto'>, [number, number]> = {
  '1:1': [1200, 1200],
  '4:5': [1080, 1350],
  '16:9': [1600, 900],
  '9:16': [900, 1600],
};

export const ALL_CANVAS_RATIOS: readonly CanvasRatioId[] = [
  'auto',
  '1:1',
  '4:5',
  '16:9',
  '9:16',
];

export function recommendRatioForShot(shotWidth: number, shotHeight: number): CanvasRatioId {
  if (shotWidth <= 0 || shotHeight <= 0) return 'auto';
  const ratio = shotWidth / shotHeight;
  if (ratio > 2.4 || ratio < 0.42) return 'auto';
  if (ratio >= 1.35) return '16:9';
  if (ratio <= 0.68) return '9:16';
  if (ratio <= 0.9) return '4:5';
  return '1:1';
}

export function computeCanvasMetrics(
  shotNaturalWidth: number,
  shotNaturalHeight: number,
  state: SceneState
): CanvasMetrics {
  const safeW = Math.max(1, shotNaturalWidth);
  const safeH = Math.max(1, shotNaturalHeight);
  const ratioId = state.canvas.ratio;
  const padding = Math.max(0, state.layout.padding);
  const shotScale = Math.min(1.15, Math.max(0.5, state.layout.scale));

  let logicalWidth: number;
  let logicalHeight: number;

  if (ratioId === 'auto') {
    // Normalize ultra-high-res Retina screenshots onto a predictable logical coordinate space
    // (long edge capped at 1600 logical px so 2x export delivers up to 3200px crisp output
    // while padding/radius/shadow stay visually consistent across all screenshot resolutions).
    const maxEdge = Math.max(safeW, safeH);
    const normFactor = maxEdge > 1600 ? 1600 / maxEdge : 1;
    const baseShotW = Math.round(safeW * normFactor);
    const baseShotH = Math.round(safeH * normFactor);
    logicalWidth = Math.max(240, baseShotW + padding * 2);
    logicalHeight = Math.max(240, baseShotH + padding * 2);
  } else {
    [logicalWidth, logicalHeight] = PRESET_LOGICAL_SIZES[ratioId];
  }

  // Fit screenshot strictly inside the padded safe box (Contain / Fit, never cropped by default).
  const maxSafePaddingX = Math.min(padding, logicalWidth * 0.42);
  const maxSafePaddingY = Math.min(padding, logicalHeight * 0.42);
  const safeBoxW = Math.max(64, logicalWidth - maxSafePaddingX * 2);
  const safeBoxH = Math.max(64, logicalHeight - maxSafePaddingY * 2);

  const fitFactor = Math.min(safeBoxW / safeW, safeBoxH / safeH);
  const drawW = Math.min(logicalWidth * 0.98, safeW * fitFactor * shotScale);
  const drawH = (drawW / safeW) * safeH;

  // Clamp if height overflows due to scale > 1
  let finalW = drawW;
  let finalH = drawH;
  if (finalH > logicalHeight * 0.98) {
    finalH = logicalHeight * 0.98;
    finalW = (finalH / safeH) * safeW;
  }

  const freeX = Math.max(0, logicalWidth - maxSafePaddingX * 2 - finalW);
  const freeY = Math.max(0, logicalHeight - maxSafePaddingY * 2 - finalH);

  let x = maxSafePaddingX + freeX / 2;
  if (state.layout.alignX === 'left') {
    x = maxSafePaddingX;
  } else if (state.layout.alignX === 'right') {
    x = logicalWidth - maxSafePaddingX - finalW;
  }

  let y = maxSafePaddingY + freeY / 2;
  if (state.layout.alignY === 'top') {
    y = maxSafePaddingY;
  } else if (state.layout.alignY === 'bottom') {
    y = logicalHeight - maxSafePaddingY - finalH;
  }

  // If scale > 1 caused shot to exceed safeBox, recenter gracefully on that axis
  if (finalW > safeBoxW) {
    x = (logicalWidth - finalW) / 2;
  }
  if (finalH > safeBoxH) {
    y = (logicalHeight - finalH) / 2;
  }

  // Apply requested export scale with pixel & edge guardrails
  const requestedScale = state.canvas.exportScale;
  let effectiveScale: number = requestedScale;
  let exportWidth = Math.round(logicalWidth * effectiveScale);
  let exportHeight = Math.round(logicalHeight * effectiveScale);
  let wasClamped = false;

  if (exportWidth > MAX_CANVAS_EDGE || exportHeight > MAX_CANVAS_EDGE) {
    const edgeFactor = MAX_CANVAS_EDGE / Math.max(exportWidth, exportHeight);
    effectiveScale *= edgeFactor;
    exportWidth = Math.max(1, Math.round(logicalWidth * effectiveScale));
    exportHeight = Math.max(1, Math.round(logicalHeight * effectiveScale));
    wasClamped = true;
  }

  const totalPixels = exportWidth * exportHeight;
  if (totalPixels > MAX_CANVAS_PIXELS) {
    const areaFactor = Math.sqrt(MAX_CANVAS_PIXELS / totalPixels);
    effectiveScale *= areaFactor;
    exportWidth = Math.max(1, Math.round(logicalWidth * effectiveScale));
    exportHeight = Math.max(1, Math.round(logicalHeight * effectiveScale));
    wasClamped = true;
  }

  const shotRatio = safeW / safeH;
  const canvasRatio = logicalWidth / logicalHeight;
  const ratioDivergence = Math.max(shotRatio / canvasRatio, canvasRatio / shotRatio);
  const shotCoverage = (finalW * finalH) / (logicalWidth * logicalHeight);
  const recommendedRatio = recommendRatioForShot(safeW, safeH);

  const ratioMismatch =
    ratioId !== 'auto' && (ratioDivergence >= 1.85 || shotCoverage < 0.24);

  return {
    logicalWidth,
    logicalHeight,
    exportWidth,
    exportHeight,
    effectiveScale,
    wasClamped,
    shotRect: { x, y, width: finalW, height: finalH },
    ratioMismatch,
    recommendedRatio: ratioMismatch && (shotRatio > 2.4 || shotRatio < 0.42) ? 'auto' : recommendedRatio,
    shotCoverage,
  };
}
