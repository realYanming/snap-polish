import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, ClipboardPaste, ShieldCheck, Upload } from 'lucide-react';
import { resolvePublicAsset } from '../data/presets';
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

  // Measure available workspace area strictly for preview fitting (NEVER used as export truth)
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
    const padY = stageSize.height < 500 ? 44 : 72;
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
      className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-[var(--studio-canvas)] p-4 pb-16 sm:p-8 sm:pb-16"
    >
      {/* Subtle architectural dot grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(var(--studio-dot) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {!shotImage ? (
        <div className="relative z-10 flex w-full max-w-md flex-col items-center rounded-3xl border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface)] px-7 py-11 text-center shadow-[var(--studio-shadow)]">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-subtle)] text-[var(--studio-ink)]">
            <ClipboardPaste className="h-5 w-5" aria-hidden="true" />
          </div>

          <h2 className="text-base font-semibold tracking-tight text-[var(--studio-ink)]">
            {t.emptyTitle}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--studio-muted)]">
            {t.emptySubtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <kbd className="font-mono-num inline-flex h-9 items-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-subtle)] px-3.5 text-xs font-medium text-[var(--studio-ink)]">
              {t.emptyPasteShortcut}
            </kbd>
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--studio-ink)] px-5 text-xs font-semibold text-[var(--studio-ink-inv)] transition-colors hover:bg-[var(--studio-ink-hover)]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.emptyUploadBtn}</span>
            </button>
          </div>

          <p className="mt-6 flex items-center gap-1.5 text-[11px] text-[var(--studio-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.emptyPrivacyNote}</span>
          </p>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center gap-3">
          <div
            className={`relative overflow-hidden transition-shadow ${
              isTransparent
                ? 'canvas-checkerboard rounded-2xl ring-1 ring-[var(--studio-border-strong)]'
                : 'shadow-[var(--studio-canvas-shadow)]'
            }`}
            style={{
              width: displaySize.width ? `${displaySize.width}px` : undefined,
              height: displaySize.height ? `${displaySize.height}px` : undefined,
              borderRadius: isTransparent
                ? '16px'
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
              className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 py-1.5 text-xs text-[var(--studio-muted)] shadow-[var(--studio-shadow)]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--studio-ink)]" aria-hidden="true" />
              <span>
                {t.mismatchHint}{' '}
                <strong className="font-semibold text-[var(--studio-ink)]">
                  {t.ratioLabels[latestMetrics.recommendedRatio].title}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onSwitchRatio(latestMetrics.recommendedRatio)}
                className="rounded-full bg-[var(--studio-ink)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--studio-ink-inv)] transition-colors hover:bg-[var(--studio-ink-hover)]"
              >
                {t.mismatchSwitchAction}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Floating creator follow capsule (DOM overlay only, never drawn into exported PNG) */}
      <a
        id="creatorFollowBadge"
        href="https://x.com/intent/follow?screen_name=realYanming"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.followAriaLabel}
        onPointerMove={(e) => {
          const cta = e.currentTarget.querySelector<HTMLElement>('#creatorFollowCta');
          if (!cta) return;
          const rect = cta.getBoundingClientRect();
          cta.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
          cta.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
        }}
        className="group absolute bottom-3 right-3 z-20 inline-flex items-center gap-3.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)]/95 py-1 pl-1 pr-1.5 shadow-[var(--studio-shadow)] backdrop-blur-md transition-all hover:border-[var(--studio-border-strong)] sm:bottom-4 sm:right-4 sm:gap-4 sm:py-1.5 sm:pl-1.5 sm:pr-2"
      >
        <span className="inline-flex min-w-0 items-center gap-2">
          <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full sm:h-7 sm:w-7">
            <img
              src={resolvePublicAsset('avatar-yanming.webp')}
              alt=""
              width={28}
              height={28}
              className="h-full w-full rounded-full object-cover"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[var(--studio-border-strong)]"
            />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-[11px] font-semibold text-[var(--studio-ink)] sm:text-xs">
              Yanming
            </span>
            <span className="hidden text-[10px] text-[var(--studio-muted)] sm:inline">
              @realYanming
            </span>
          </span>
        </span>
        <span
          id="creatorFollowCta"
          className="cta-luminous inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold sm:h-7 sm:px-3"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="h-2.5 w-2.5 fill-current sm:h-3 sm:w-3"
          >
            <path d="M13.6823 10.6218L20.2391 3H18.6854L12.9921 9.61788L8.44486 3H3.2002L10.0765 13.0074L3.2002 21H4.75404L10.7663 14.0113L15.5685 21H20.8131L13.6819 10.6218H13.6823ZM11.5541 13.0956L10.8574 12.0991L5.31391 4.16971H7.70053L12.1742 10.5689L12.8709 11.5655L18.6861 19.8835H16.2995L11.5541 13.096V13.0956Z" />
          </svg>
          <span>{t.followCta}</span>
        </span>
      </a>

      {/* Drag & drop overlay */}
      {isDraggingOver && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-4 z-40 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[var(--studio-ink)] bg-[var(--studio-surface)]/92 backdrop-blur-sm"
        >
          <Upload className="mb-2.5 h-7 w-7 text-[var(--studio-ink)]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[var(--studio-ink)]">{t.dropOverlayTitle}</p>
          <p className="mt-1 text-xs text-[var(--studio-muted)]">{t.dropOverlaySubtitle}</p>
        </div>
      )}
    </main>
  );
}
