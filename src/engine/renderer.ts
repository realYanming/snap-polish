import { drawAsciiSurface } from './ascii';
import { computeCanvasMetrics } from './layout';
import type { CanvasMetrics, GradientConfig, SceneState } from './types';

export interface RenderOptions {
  mode: 'preview' | 'export';
  previewWidth?: number;
  previewHeight?: number;
}

let cachedFilterSupport: boolean | null = null;

function supportsCanvasFilter(): boolean {
  if (cachedFilterSupport !== null) return cachedFilterSupport;
  try {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 4;
    const ctx = c.getContext('2d');
    if (!ctx) {
      cachedFilterSupport = false;
      return false;
    }
    ctx.filter = 'blur(2px)';
    cachedFilterSupport = ctx.filter === 'blur(2px)';
  } catch {
    cachedFilterSupport = false;
  }
  return cachedFilterSupport;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  if (r === 0) {
    ctx.rect(x, y, width, height);
    ctx.closePath();
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillLinearGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  gradientConfig: GradientConfig
): void {
  const radians = ((gradientConfig.angle - 90) * Math.PI) / 180;
  const length =
    Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians));
  const cx = width / 2;
  const cy = height / 2;
  const dx = (Math.cos(radians) * length) / 2;
  const dy = (Math.sin(radians) * length) / 2;

  const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  for (const stop of gradientConfig.stops) {
    grad.addColorStop(Math.min(1, Math.max(0, stop.offset)), stop.color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (gradientConfig.radials) {
    const maxDim = Math.max(width, height);
    for (const radial of gradientConfig.radials) {
      const rx = width * radial.cx;
      const ry = height * radial.cy;
      const rr = Math.max(1, maxDim * radial.radius);
      const rGrad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rr);
      for (const stop of radial.stops) {
        rGrad.addColorStop(Math.min(1, Math.max(0, stop.offset)), stop.color);
      }
      ctx.fillStyle = rGrad;
      ctx.fillRect(0, 0, width, height);
    }
  }
}

/**
 * Computes cover-cropped source rectangle on an image given target dimensions, zoom, and focal point.
 */
function computeCoverRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  zoom: number,
  posX: number,
  posY: number
): { sx: number; sy: number; sw: number; sh: number } {
  const safeZoom = Math.max(1, zoom);
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  let cropW = srcW;
  let cropH = srcH;

  if (srcRatio > dstRatio) {
    cropW = srcH * dstRatio;
  } else {
    cropH = srcW / dstRatio;
  }

  cropW /= safeZoom;
  cropH /= safeZoom;

  const maxOffsetX = Math.max(0, srcW - cropW);
  const maxOffsetY = Math.max(0, srcH - cropH);

  return {
    sx: maxOffsetX * Math.min(1, Math.max(0, posX)),
    sy: maxOffsetY * Math.min(1, Math.max(0, posY)),
    sw: cropW,
    sh: cropH,
  };
}

/**
 * Fast separable 3-pass box blur fallback for environments without CanvasRenderingContext2D.filter.
 */
function boxBlurImageData(data: Uint8ClampedArray, w: number, h: number, radius: number): void {
  const r = Math.max(1, Math.min(60, Math.round(radius)));
  const temp = new Uint8ClampedArray(data.length);
  const div = r * 2 + 1;

  for (let pass = 0; pass < 3; pass++) {
    // Horizontal pass
    for (let y = 0; y < h; y++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      const rowOff = y * w;
      for (let dx = -r; dx <= r; dx++) {
        const cx = Math.min(w - 1, Math.max(0, dx));
        const idx = (rowOff + cx) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
      }
      for (let x = 0; x < w; x++) {
        const out = (rowOff + x) * 4;
        temp[out] = (rSum / div) | 0;
        temp[out + 1] = (gSum / div) | 0;
        temp[out + 2] = (bSum / div) | 0;
        temp[out + 3] = 255;

        const addX = Math.min(w - 1, x + r + 1);
        const remX = Math.max(0, x - r);
        const addIdx = (rowOff + addX) * 4;
        const remIdx = (rowOff + remX) * 4;
        rSum += data[addIdx] - data[remIdx];
        gSum += data[addIdx + 1] - data[remIdx + 1];
        bSum += data[addIdx + 2] - data[remIdx + 2];
      }
    }

    // Vertical pass
    for (let x = 0; x < w; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      for (let dy = -r; dy <= r; dy++) {
        const cy = Math.min(h - 1, Math.max(0, dy));
        const idx = (cy * w + x) * 4;
        rSum += temp[idx];
        gSum += temp[idx + 1];
        bSum += temp[idx + 2];
      }
      for (let y = 0; y < h; y++) {
        const out = (y * w + x) * 4;
        data[out] = (rSum / div) | 0;
        data[out + 1] = (gSum / div) | 0;
        data[out + 2] = (bSum / div) | 0;
        data[out + 3] = 255;

        const addY = Math.min(h - 1, y + r + 1);
        const remY = Math.max(0, y - r);
        const addIdx = (addY * w + x) * 4;
        const remIdx = (remY * w + x) * 4;
        rSum += temp[addIdx] - temp[remIdx];
        gSum += temp[addIdx + 1] - temp[remIdx + 1];
        bSum += temp[addIdx + 2] - temp[remIdx + 2];
      }
    }
  }
}

/**
 * Draws an image with cover framing, brightness, and overscanned edge-clamped blur
 * so Gaussian blur NEVER produces transparent or white border bleed.
 */
function drawImageBackground(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  dstW: number,
  dstH: number,
  scale: number,
  state: SceneState,
  mode: 'preview' | 'export'
): void {
  const { blur, brightness, zoom, positionX, positionY, imagePixelated, overlayColor, overlayOpacity } =
    state.background;

  const srcW = image.naturalWidth;
  const srcH = image.naturalHeight;
  if (srcW <= 0 || srcH <= 0) return;

  const cover = computeCoverRect(srcW, srcH, dstW, dstH, zoom, positionX, positionY);
  const blurLogical = Math.max(0, blur);
  const needsBlur = blurLogical > 0.25;
  const needsBrightness = Math.abs(brightness - 1) > 0.01;

  if (!needsBlur && !needsBrightness) {
    ctx.save();
    ctx.imageSmoothingEnabled = !imagePixelated;
    if (!imagePixelated) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, cover.sx, cover.sy, cover.sw, cover.sh, 0, 0, dstW, dstH);
    ctx.restore();
  } else {
    // Work in a bounded offscreen buffer so preview stays 60fps and export stays crisp & fast
    const maxWorkEdge = mode === 'preview' ? 640 : 1440;
    const workScale = Math.min(1, maxWorkEdge / Math.max(dstW, dstH));
    const innerW = Math.max(16, Math.round(dstW * workScale));
    const innerH = Math.max(16, Math.round(dstH * workScale));
    const blurWorkPx = blurLogical * scale * workScale;
    const pad = needsBlur ? Math.min(320, Math.max(12, Math.ceil(blurWorkPx * 3.2))) : 0;

    const srcBuf = document.createElement('canvas');
    srcBuf.width = innerW + pad * 2;
    srcBuf.height = innerH + pad * 2;
    const srcCtx = srcBuf.getContext('2d');

    if (srcCtx) {
      srcCtx.imageSmoothingEnabled = !imagePixelated || needsBlur;
      srcCtx.imageSmoothingQuality = 'high';
      // 1. Draw main cover region into center [pad, pad, innerW, innerH]
      srcCtx.drawImage(image, cover.sx, cover.sy, cover.sw, cover.sh, pad, pad, innerW, innerH);

      // 2. Clamp-extend 1px border strips outward into the overscan padding
      //    so the blur kernel only samples real edge colors, eliminating edge bleed completely.
      if (pad > 0) {
        // Top strip
        srcCtx.drawImage(srcBuf, pad, pad, innerW, 1, pad, 0, innerW, pad);
        // Bottom strip
        srcCtx.drawImage(srcBuf, pad, pad + innerH - 1, innerW, 1, pad, pad + innerH, innerW, pad);
        // Left strip (full height including top/bottom corners)
        srcCtx.drawImage(srcBuf, pad, 0, 1, innerH + pad * 2, 0, 0, pad, innerH + pad * 2);
        // Right strip (full height including top/bottom corners)
        srcCtx.drawImage(
          srcBuf,
          pad + innerW - 1,
          0,
          1,
          innerH + pad * 2,
          pad + innerW,
          0,
          pad,
          innerH + pad * 2
        );
      }

      if (supportsCanvasFilter()) {
        const filteredBuf = document.createElement('canvas');
        filteredBuf.width = innerW;
        filteredBuf.height = innerH;
        const fCtx = filteredBuf.getContext('2d');
        if (fCtx) {
          // Opaque base pass guarantees 255 alpha even on extreme Gaussian tail corners
          fCtx.filter = needsBrightness ? `brightness(${brightness.toFixed(3)})` : 'none';
          fCtx.drawImage(srcBuf, -pad, -pad);

          const filters: string[] = [];
          if (needsBlur) filters.push(`blur(${blurWorkPx.toFixed(2)}px)`);
          if (needsBrightness) filters.push(`brightness(${brightness.toFixed(3)})`);
          fCtx.filter = filters.join(' ');
          fCtx.drawImage(srcBuf, -pad, -pad);
          fCtx.filter = 'none';

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(filteredBuf, 0, 0, innerW, innerH, 0, 0, dstW, dstH);
          ctx.restore();
        }
      } else {
        // Fallback when ctx.filter is unavailable
        if (needsBlur) {
          const imgData = srcCtx.getImageData(0, 0, srcBuf.width, srcBuf.height);
          boxBlurImageData(imgData.data, srcBuf.width, srcBuf.height, blurWorkPx);
          if (needsBrightness) {
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              d[i] = Math.min(255, Math.round(d[i] * brightness));
              d[i + 1] = Math.min(255, Math.round(d[i + 1] * brightness));
              d[i + 2] = Math.min(255, Math.round(d[i + 2] * brightness));
            }
          }
          srcCtx.putImageData(imgData, 0, 0);
        } else if (needsBrightness) {
          const imgData = srcCtx.getImageData(pad, pad, innerW, innerH);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            d[i] = Math.min(255, Math.round(d[i] * brightness));
            d[i + 1] = Math.min(255, Math.round(d[i + 1] * brightness));
            d[i + 2] = Math.min(255, Math.round(d[i + 2] * brightness));
          }
          srcCtx.putImageData(imgData, pad, pad);
        }

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(srcBuf, pad, pad, innerW, innerH, 0, 0, dstW, dstH);
        ctx.restore();
      }
    }
  }

  // Optional subtle tint / scrim overlay for contrast control
  if (overlayOpacity > 0.001) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, Math.max(0, overlayOpacity));
    ctx.fillStyle = overlayColor;
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.restore();
  }
}

/**
 * Draws a native vector-level ASCII background directly at output resolution,
 * with overscanned edge-bleed-free blur & brightness when Adjust controls are active.
 */
function drawAsciiBackground(
  ctx: CanvasRenderingContext2D,
  dstW: number,
  dstH: number,
  logicalW: number,
  logicalH: number,
  scale: number,
  state: SceneState,
  mode: 'preview' | 'export'
): void {
  const { ascii, blur, brightness, zoom, positionX, positionY, overlayColor, overlayOpacity } =
    state.background;

  const blurLogical = Math.max(0, blur);
  const needsBlur = blurLogical > 0.25;
  const needsBrightness = Math.abs(brightness - 1) > 0.01;

  if (!needsBlur && !needsBrightness) {
    drawAsciiSurface(ctx, {
      config: ascii,
      width: dstW,
      height: dstH,
      logicalWidth: logicalW,
      logicalHeight: logicalH,
      zoom,
      positionX,
      positionY,
    });
  } else {
    const maxWorkEdge = mode === 'preview' ? 760 : 1920;
    const workScale = Math.min(1, maxWorkEdge / Math.max(dstW, dstH));
    const innerW = Math.max(16, Math.round(dstW * workScale));
    const innerH = Math.max(16, Math.round(dstH * workScale));
    const blurWorkPx = blurLogical * scale * workScale;
    const pad = needsBlur ? Math.min(320, Math.max(12, Math.ceil(blurWorkPx * 3.2))) : 0;

    const srcBuf = document.createElement('canvas');
    srcBuf.width = innerW + pad * 2;
    srcBuf.height = innerH + pad * 2;
    const srcCtx = srcBuf.getContext('2d');

    if (srcCtx) {
      // Render ASCII continuously across overscan region so blur kernel never hits transparent edges
      drawAsciiSurface(srcCtx, {
        config: ascii,
        width: srcBuf.width,
        height: srcBuf.height,
        logicalWidth: logicalW,
        logicalHeight: logicalH,
        zoom,
        positionX,
        positionY,
        offsetX: pad,
        offsetY: pad,
        innerWidth: innerW,
        innerHeight: innerH,
      });

      if (supportsCanvasFilter()) {
        const filteredBuf = document.createElement('canvas');
        filteredBuf.width = innerW;
        filteredBuf.height = innerH;
        const fCtx = filteredBuf.getContext('2d');
        if (fCtx) {
          fCtx.filter = needsBrightness ? `brightness(${brightness.toFixed(3)})` : 'none';
          fCtx.drawImage(srcBuf, -pad, -pad);

          const filters: string[] = [];
          if (needsBlur) filters.push(`blur(${blurWorkPx.toFixed(2)}px)`);
          if (needsBrightness) filters.push(`brightness(${brightness.toFixed(3)})`);
          fCtx.filter = filters.join(' ');
          fCtx.drawImage(srcBuf, -pad, -pad);
          fCtx.filter = 'none';

          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(filteredBuf, 0, 0, innerW, innerH, 0, 0, dstW, dstH);
          ctx.restore();
        }
      } else {
        if (needsBlur) {
          const imgData = srcCtx.getImageData(0, 0, srcBuf.width, srcBuf.height);
          boxBlurImageData(imgData.data, srcBuf.width, srcBuf.height, blurWorkPx);
          if (needsBrightness) {
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              d[i] = Math.min(255, Math.round(d[i] * brightness));
              d[i + 1] = Math.min(255, Math.round(d[i + 1] * brightness));
              d[i + 2] = Math.min(255, Math.round(d[i + 2] * brightness));
            }
          }
          srcCtx.putImageData(imgData, 0, 0);
        } else if (needsBrightness) {
          const imgData = srcCtx.getImageData(pad, pad, innerW, innerH);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            d[i] = Math.min(255, Math.round(d[i] * brightness));
            d[i + 1] = Math.min(255, Math.round(d[i + 1] * brightness));
            d[i + 2] = Math.min(255, Math.round(d[i + 2] * brightness));
          }
          srcCtx.putImageData(imgData, pad, pad);
        }

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(srcBuf, pad, pad, innerW, innerH, 0, 0, dstW, dstH);
        ctx.restore();
      }
    }
  }

  if (overlayOpacity > 0.001) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, Math.max(0, overlayOpacity));
    ctx.fillStyle = overlayColor;
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.restore();
  }
}

function drawShotShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  shadowDepth: number,
  scale: number
): void {
  if (shadowDepth <= 0) return;

  const layers = [
    {
      offsetY: shadowDepth * 0.56,
      blur: 14 + shadowDepth * 2.0,
      alpha: Math.min(0.46, 0.12 + shadowDepth / 195),
    },
    {
      offsetY: shadowDepth * 0.24,
      blur: 6 + shadowDepth * 0.85,
      alpha: Math.min(0.28, 0.08 + shadowDepth / 290),
    },
  ];

  for (const layer of layers) {
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${layer.alpha.toFixed(3)})`;
    ctx.shadowBlur = layer.blur * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = layer.offsetY * scale;
    ctx.fillStyle = '#000000';
    drawRoundedRectPath(ctx, x, y, width, height, radius);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Unified rendering entry point used by BOTH live preview canvas and high-res export canvas.
 */
export function renderSceneToCanvas(
  canvas: HTMLCanvasElement,
  shotImage: HTMLImageElement,
  bgImage: HTMLImageElement | null,
  state: SceneState,
  options: RenderOptions
): CanvasMetrics {
  const metrics = computeCanvasMetrics(
    shotImage.naturalWidth,
    shotImage.naturalHeight,
    state
  );

  let targetW: number;
  let targetH: number;
  let scale: number;

  if (options.mode === 'export') {
    targetW = metrics.exportWidth;
    targetH = metrics.exportHeight;
    scale = targetW / metrics.logicalWidth;
  } else {
    targetW = Math.max(1, Math.round(options.previewWidth ?? metrics.logicalWidth));
    targetH = Math.max(1, Math.round(options.previewHeight ?? metrics.logicalHeight));
    scale = targetW / metrics.logicalWidth;
  }

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ERR_CANVAS_CONTEXT');
  }

  ctx.clearRect(0, 0, targetW, targetH);

  // 1. Frame clipping + background layer
  const frameRadius = state.background.type === 'transparent' ? 0 : state.style.frameRadius * scale;
  ctx.save();
  drawRoundedRectPath(ctx, 0, 0, targetW, targetH, frameRadius);
  ctx.clip();

  switch (state.background.type) {
    case 'transparent':
      // Intentionally leave transparent with ZERO artificial outer border.
      break;
    case 'solid':
      ctx.fillStyle = state.background.solidColor;
      ctx.fillRect(0, 0, targetW, targetH);
      break;
    case 'gradient':
      fillLinearGradient(ctx, targetW, targetH, state.background.gradient);
      break;
    case 'screenshotBlur':
      drawImageBackground(ctx, shotImage, targetW, targetH, scale, state, options.mode);
      break;
    case 'ascii':
      drawAsciiBackground(
        ctx,
        targetW,
        targetH,
        metrics.logicalWidth,
        metrics.logicalHeight,
        scale,
        state,
        options.mode
      );
      break;
    case 'image':
      if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
        drawImageBackground(ctx, bgImage, targetW, targetH, scale, state, options.mode);
      } else {
        // Graceful fallback while image loads
        ctx.fillStyle = '#1f2228';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      break;
  }

  // 2. Screenshot layer (shadow -> clipped crisp image -> optional hairline border)
  const sx = metrics.shotRect.x * scale;
  const sy = metrics.shotRect.y * scale;
  const sw = metrics.shotRect.width * scale;
  const sh = metrics.shotRect.height * scale;
  const shotRadius = state.style.shotRadius * scale;

  drawShotShadow(ctx, sx, sy, sw, sh, shotRadius, state.style.shadow, scale);

  ctx.save();
  drawRoundedRectPath(ctx, sx, sy, sw, sh, shotRadius);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    shotImage,
    0,
    0,
    shotImage.naturalWidth,
    shotImage.naturalHeight,
    sx,
    sy,
    sw,
    sh
  );
  ctx.restore();

  if (state.style.borderWidth > 0) {
    ctx.save();
    const lw = state.style.borderWidth * scale;
    drawRoundedRectPath(
      ctx,
      sx + lw / 2,
      sy + lw / 2,
      Math.max(0, sw - lw),
      Math.max(0, sh - lw),
      Math.max(0, shotRadius - lw / 2)
    );
    ctx.strokeStyle = state.style.borderColor;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  return metrics;
}
