import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, ClipboardPaste, ShieldCheck, Upload } from 'lucide-react';
import { computeCanvasMetrics } from '../engine/layout';
import { renderSceneToCanvas } from '../engine/renderer';
import type { CanvasMetrics, CanvasRatioId, SceneState } from '../engine/types';
import type { TranslationPack } from '../data/i18n';

interface WorkspaceCanvasProps {
  t: TranslationPack;
  state: SceneState;
  shotImage: HTMLImageElement | null;
  bgImage: HTMLImageElement | null;
  bgImageVersion: number;
  isDraggingOver: boolean;
  onUploadClick: () => void;
  onMetricsUpdate: (metrics: CanvasMetrics | null, previewZoomPercent: number | null) => void;
  onSwitchRatio: (ratio: CanvasRatioId) => void;
}

export function WorkspaceCanvas({
  t,
  state,
  shotImage,
  bgImage,
  bgImageVersion,
  isDraggingOver,
  onUploadClick,
  onMetricsUpdate,
  onSwitchRatio,
}: WorkspaceCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 960,
    height: 640,
  });
  const [latestMetrics, setLatestMetrics] = useState<CanvasMetrics | null>(null);
  const [displaySize, setDisplaySize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // Measure available workspace area strictly for preview fitting (NEVER used as export truth!)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({
        width: Math.max(240, rect.width),
        height: Math.max(220, rect.height),
      });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-render shared Canvas engine whenever state, image, background, or stage size changes
  useLayoutEffect(() => {
    if (!shotImage || !shotImage.complete || shotImage.naturalWidth <= 0) {
      setLatestMetrics(null);
      onMetricsUpdate(null, null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const metrics = computeCanvasMetrics(
      shotImage.naturalWidth,
      shotImage.naturalHeight,
      state
    );

    const padX = stageSize.width < 640 ? 24 : 56;
    const padY = stageSize.height < 500 ? 32 : 64;
    const availW = Math.max(180, stageSize.width - padX * 2);
    const availH = Math.max(160, stageSize.height - padY * 2);

    const fitScale = Math.min(
      availW / metrics.logicalWidth,
      availH / metrics.logicalHeight,
      1
    );

    const cssW = Math.max(120, Math.round(metrics.logicalWidth * fitScale));
    const cssH = Math.max(120, Math.round(metrics.logicalHeight * fitScale));

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pixelW = Math.round(cssW * dpr);
    const pixelH = Math.round(cssH * dpr);

    renderSceneToCanvas(canvas, shotImage, bgImage, state, {
      mode: 'preview',
      previewWidth: pixelW,
      previewHeight: pixelH,
    });

    setDisplaySize({ width: cssW, height: cssH });
    setLatestMetrics(metrics);

    const zoomPercent = Math.max(
      1,
      Math.round((cssW / metrics.exportWidth) * 100)
    );
    onMetricsUpdate(metrics, zoomPercent);
  }, [shotImage, bgImage, bgImageVersion, state, stageSize, onMetricsUpdate]);

  const isTransparent = state.background.type === 'transparent';

  return (
    <main
      ref={stageRef}
      className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-[#0b0c0e] p-4 sm:p-8"
    >
      {/* Subtle studio dot grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {!shotImage ? (
        <div className="relative z-10 flex w-full max-w-md flex-col items-center rounded-xl border border-dashed border-white/15 bg-[#121316]/90 px-6 py-10 text-center">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#181a1f] text-zinc-300">
            <ClipboardPaste className="h-5 w-5" aria-hidden="true" />
          </div>

          <h2 className="text-base font-semibold tracking-tight text-zinc-100">
            {t.emptyTitle}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            {t.emptySubtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <kbd className="font-mono-num inline-flex h-9 items-center rounded-md border border-white/10 bg-[#181a1f] px-3 text-xs font-medium text-zinc-200">
              {t.emptyPasteShortcut}
            </kbd>
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-500"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.emptyUploadBtn}</span>
            </button>
          </div>

          <p className="mt-6 flex items-center gap-1.5 text-[11px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
            <span>{t.emptyPrivacyNote}</span>
          </p>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div
            className={`relative overflow-hidden transition-shadow ${
              isTransparent
                ? 'canvas-checkerboard rounded-lg ring-1 ring-white/15'
                : 'shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)]'
            }`}
            style={{
              width: displaySize.width ? `${displaySize.width}px` : undefined,
              height: displaySize.height ? `${displaySize.height}px` : undefined,
              borderRadius: isTransparent
                ? '8px'
                : `${Math.round(
                    state.style.frameRadius *
                      (latestMetrics && displaySize.width
                        ? displaySize.width / latestMetrics.logicalWidth
                        : 1)
                  )}px`,
            }}
          >
            <canvas
              ref={canvasRef}
              id="studioPreviewCanvas"
              aria-label="Screenshot studio preview"
              className="block h-full w-full"
            />
          </div>

          {latestMetrics?.ratioMismatch && (
            <div
              role="note"
              className="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-amber-400/20 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200/95"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                {t.mismatchHint}{' '}
                <strong className="font-semibold text-amber-100">
                  {t.ratioLabels[latestMetrics.recommendedRatio].title}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onSwitchRatio(latestMetrics.recommendedRatio)}
                className="rounded bg-amber-400/20 px-2 py-0.5 text-[11px] font-medium text-amber-100 transition-colors hover:bg-amber-400/30"
              >
                {t.mismatchSwitchAction}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Drag & drop overlay */}
      {isDraggingOver && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-3 z-40 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-400/80 bg-[#0b0c0e]/90 backdrop-blur-xs"
        >
          <Upload className="mb-2.5 h-7 w-7 text-blue-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-100">{t.dropOverlayTitle}</p>
          <p className="mt-1 text-xs text-zinc-400">{t.dropOverlaySubtitle}</p>
        </div>
      )}
    </main>
  );
}
