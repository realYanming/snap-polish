import { renderSceneToCanvas } from './renderer';
import type { CanvasMetrics, SceneState } from './types';

export async function ensureImageDecoded(img: HTMLImageElement): Promise<void> {
  if (img.complete && img.naturalWidth > 0) return;
  if (typeof img.decode === 'function') {
    await img.decode();
    return;
  }
  await new Promise<void>((resolve, reject) => {
    img.addEventListener('load', () => resolve(), { once: true });
    img.addEventListener('error', () => reject(new Error('ERR_IMAGE_LOAD')), { once: true });
  });
}

export async function exportSceneToPngBlob(
  shotImage: HTMLImageElement,
  bgImage: HTMLImageElement | null,
  state: SceneState
): Promise<{ blob: Blob; metrics: CanvasMetrics }> {
  await ensureImageDecoded(shotImage);
  if (bgImage && state.background.type === 'image') {
    await ensureImageDecoded(bgImage);
  }

  const canvas = document.createElement('canvas');
  const metrics = renderSceneToCanvas(canvas, shotImage, bgImage, state, {
    mode: 'export',
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (!result) {
        reject(new Error('ERR_PNG_FAILED'));
        return;
      }
      resolve(result);
    }, 'image/png');
  });

  // Free backing store immediately after encoding
  canvas.width = 0;
  canvas.height = 0;

  return { blob, metrics };
}

export function canWriteImageToClipboard(): boolean {
  const ClipboardItemCtor = window.ClipboardItem;
  if (!navigator.clipboard || typeof navigator.clipboard.write !== 'function') return false;
  if (typeof ClipboardItemCtor === 'undefined') return false;
  if (
    typeof ClipboardItemCtor.supports === 'function' &&
    !ClipboardItemCtor.supports('image/png')
  ) {
    return false;
  }
  return true;
}

/**
 * Copies rendered PNG to clipboard. Passes Promise<Blob> synchronously inside the
 * user-gesture turn to maximize Safari compatibility, with direct-Blob fallback.
 */
export async function copySceneToClipboard(
  produceBlob: () => Promise<Blob>
): Promise<void> {
  if (!canWriteImageToClipboard()) {
    throw new Error('ERR_COPY_UNSUPPORTED');
  }

  const ClipboardItemCtor = window.ClipboardItem;
  const blobPromise = produceBlob();

  try {
    const item = new ClipboardItemCtor({ 'image/png': blobPromise });
    await navigator.clipboard.write([item]);
    return;
  } catch (err) {
    // Fallback for browsers that only accept resolved Blob inside ClipboardItem
    if (err instanceof TypeError) {
      const resolvedBlob = await blobPromise;
      const fallbackItem = new ClipboardItemCtor({ 'image/png': resolvedBlob });
      await navigator.clipboard.write([fallbackItem]);
      return;
    }
    throw err;
  }
}

export function triggerPngDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';

  if ('download' in link) {
    document.body.appendChild(link);
    link.click();
    link.remove();
  } else {
    window.open(url, '_blank', 'noopener');
  }

  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}
