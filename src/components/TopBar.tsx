import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  Moon,
  PanelRight,
  Sun,
} from 'lucide-react';
import { ALL_CANVAS_RATIOS, computeCanvasMetrics } from '../engine/layout';
import type {
  CanvasMetrics,
  CanvasRatioId,
  ExportScale,
  Language,
  SceneState,
} from '../engine/types';
import type { TranslationPack } from '../data/i18n';

export type StudioTheme = 'light' | 'dark';

interface TopBarProps {
  t: TranslationPack;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  theme: StudioTheme;
  onToggleTheme: () => void;
  state: SceneState;
  hasImage: boolean;
  shotNaturalSize: { width: number; height: number } | null;
  metrics: CanvasMetrics | null;
  previewZoomPercent: number | null;
  copyPhase: 'idle' | 'copying' | 'copied';
  isExporting: boolean;
  onUploadClick: () => void;
  onRatioChange: (ratio: CanvasRatioId) => void;
  onExportScaleChange: (scale: ExportScale) => void;
  onCopy: () => void;
  onDownload: (scaleOverride?: ExportScale) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
}

function RatioGlyph({ ratio }: { ratio: CanvasRatioId }) {
  const dims: Record<CanvasRatioId, { w: number; h: number }> = {
    auto: { w: 14, h: 10 },
    '1:1': { w: 12, h: 12 },
    '4:5': { w: 10, h: 13 },
    '16:9': { w: 15, h: 9 },
    '9:16': { w: 9, h: 15 },
  };
  const { w, h } = dims[ratio];
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
    >
      <span
        className={`rounded-[2px] border ${
          ratio === 'auto' ? 'border-dashed border-current' : 'border-current'
        }`}
        style={{ width: `${w}px`, height: `${h}px` }}
      />
    </span>
  );
}

export function TopBar({
  t,
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  state,
  hasImage,
  shotNaturalSize,
  metrics,
  previewZoomPercent,
  copyPhase,
  isExporting,
  onUploadClick,
  onRatioChange,
  onExportScaleChange,
  onCopy,
  onDownload,
  inspectorOpen,
  onToggleInspector,
}: TopBarProps) {
  const [ratioOpen, setRatioOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const ratioRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (ratioRef.current && !ratioRef.current.contains(e.target as Node)) {
        setRatioOpen(false);
      }
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRatioOpen(false);
        setExportOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const scale1Metrics = shotNaturalSize
    ? computeCanvasMetrics(shotNaturalSize.width, shotNaturalSize.height, {
        ...state,
        canvas: { ...state.canvas, exportScale: 1 },
      })
    : null;

  const scale2Metrics = shotNaturalSize
    ? computeCanvasMetrics(shotNaturalSize.width, shotNaturalSize.height, {
        ...state,
        canvas: { ...state.canvas, exportScale: 2 },
      })
    : null;

  const recommendedRatio = metrics?.recommendedRatio ?? 'auto';

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-1 border-b border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 sm:gap-2 sm:px-4">
      {/* Left: Brand & Replace Pill */}
      <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <rect
                x="2"
                y="2.5"
                width="12"
                height="11"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <rect
                x="4.5"
                y="5"
                width="7"
                height="6"
                rx="1"
                fill="currentColor"
              />
            </svg>
          </span>
          <h1 className="sr-only text-sm font-semibold tracking-tight text-[var(--studio-ink)] sm:not-sr-only">
            {t.brandName}
          </h1>
        </div>

        <button
          type="button"
          onClick={onUploadClick}
          aria-label={hasImage ? t.replaceImage : t.uploadImage}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--studio-border)] bg-[var(--studio-subtle)] px-2.5 text-xs font-medium text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-hover)] sm:px-3"
        >
          <ImagePlus className="h-3.5 w-3.5 shrink-0 text-[var(--studio-muted)]" aria-hidden="true" />
          <span className="hidden sm:inline">
            {hasImage ? t.replaceImage : t.uploadImage}
          </span>
        </button>
      </div>

      {/* Center: Canvas Ratio Pill & Output Resolution Pill */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div ref={ratioRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={ratioOpen}
            aria-label={t.ratioMenuLabel}
            onClick={() => {
              setRatioOpen((v) => !v);
              setExportOpen(false);
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2.5 text-xs font-medium text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-subtle)] sm:gap-1.5 sm:px-3.5"
          >
            <span className="hidden sm:inline-flex">
              <RatioGlyph ratio={state.canvas.ratio} />
            </span>
            <span>{t.ratioLabels[state.canvas.ratio].title}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--studio-muted)]" aria-hidden="true" />
          </button>

          {ratioOpen && (
            <div
              role="menu"
              aria-label={t.ratioMenuLabel}
              className="absolute left-1/2 top-full z-40 mt-2 w-60 -translate-x-1/2 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-1.5 shadow-[var(--studio-shadow)]"
            >
              {ALL_CANVAS_RATIOS.map((ratioId) => {
                const active = state.canvas.ratio === ratioId;
                const isRec = hasImage && recommendedRatio === ratioId;
                return (
                  <button
                    key={ratioId}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onRatioChange(ratioId);
                      setRatioOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                        : 'text-[var(--studio-ink)] hover:bg-[var(--studio-subtle)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <RatioGlyph ratio={ratioId} />
                      <span className="flex flex-col">
                        <span className="flex items-center gap-1.5 font-medium">
                          {t.ratioLabels[ratioId].title}
                          {isRec && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                active
                                  ? 'bg-[var(--studio-ink-inv)]/20 text-[var(--studio-ink-inv)]'
                                  : 'bg-[var(--studio-subtle)] text-[var(--studio-muted)]'
                              }`}
                            >
                              {t.recommended}
                            </span>
                          )}
                        </span>
                        <span
                          className={`text-[11px] ${
                            active
                              ? 'text-[var(--studio-ink-inv)]/75'
                              : 'text-[var(--studio-muted)]'
                          }`}
                        >
                          {t.ratioLabels[ratioId].subtitle}
                        </span>
                      </span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {metrics && (
          <div
            className="font-mono-num hidden items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--studio-muted)] md:inline-flex"
            title={metrics.wasClamped ? t.clampedNotice : undefined}
          >
            <span>
              {metrics.exportWidth} × {metrics.exportHeight}
            </span>
            {previewZoomPercent !== null && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span>{previewZoomPercent}%</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Right: Theme Toggle + Language Pill + Save Pill + High-Contrast Ink Copy Pill */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <button
          id="themeToggleBtn"
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? t.themeToDark : t.themeToLight}
          title={theme === 'light' ? t.themeToDark : t.themeToLight}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] transition-colors hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-subtle)]"
        >
          {theme === 'light' ? (
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onLanguageChange(language === 'zh' ? 'en' : 'zh')}
          aria-label={language === 'zh' ? 'Switch to English' : '切换为中文'}
          className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] px-2 text-xs font-medium text-[var(--studio-muted)] transition-colors hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-subtle)] hover:text-[var(--studio-ink)] sm:px-2.5"
        >
          {language === 'zh' ? 'EN' : '中文'}
        </button>

        {/* Split Save Pill: PNG · 2x + scale dropdown */}
        <div ref={exportRef} className="relative flex shrink-0 items-center">
          <div className="inline-flex h-8 shrink-0 overflow-hidden rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)]">
            <button
              type="button"
              disabled={!hasImage || isExporting}
              onClick={() => onDownload()}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap pl-2.5 pr-2 text-xs font-medium text-[var(--studio-ink)] transition-colors hover:bg-[var(--studio-subtle)] disabled:cursor-not-allowed disabled:opacity-40 sm:gap-1.5 sm:pl-3 sm:pr-2.5"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5 shrink-0 text-[var(--studio-muted)]" aria-hidden="true" />
              )}
              <span className="font-mono-num">
                <span className="hidden sm:inline">PNG · </span>
                {state.canvas.exportScale}x
              </span>
            </button>
            <button
              type="button"
              disabled={!hasImage || isExporting}
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              aria-label={t.exportMenuLabel}
              onClick={() => {
                setExportOpen((v) => !v);
                setRatioOpen(false);
              }}
              className="inline-flex items-center border-l border-[var(--studio-border)] pl-1.5 pr-2 text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-subtle)] hover:text-[var(--studio-ink)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {exportOpen && (
            <div
              role="menu"
              aria-label={t.exportMenuLabel}
              className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-1.5 shadow-[var(--studio-shadow)]"
            >
              {([1, 2] as const).map((scale) => {
                const active = state.canvas.exportScale === scale;
                const m = scale === 1 ? scale1Metrics : scale2Metrics;
                return (
                  <button
                    key={scale}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onExportScaleChange(scale);
                      setExportOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                        : 'text-[var(--studio-ink)] hover:bg-[var(--studio-subtle)]'
                    }`}
                  >
                    <span className="flex flex-col">
                      <span className="font-mono-num font-medium">
                        {scale === 1 ? t.exportScale1x : t.exportScale2x}
                      </span>
                      <span
                        className={`font-mono-num text-[11px] ${
                          active
                            ? 'text-[var(--studio-ink-inv)]/75'
                            : 'text-[var(--studio-muted)]'
                        }`}
                      >
                        {m
                          ? `${m.exportWidth} × ${m.exportHeight}`
                          : scale === 1
                            ? t.exportStandardHint
                            : t.exportRetinaHint}
                      </span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                );
              })}
              <hr aria-hidden="true" className="my-1.5 border-[var(--studio-border)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onDownload();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--studio-ink)] transition-colors hover:bg-[var(--studio-subtle)]"
              >
                <Download className="h-3.5 w-3.5 text-[var(--studio-muted)]" aria-hidden="true" />
                <span>{t.downloadPng}</span>
              </button>
            </div>
          )}
        </div>

        {/* Sole Primary CTA: Luminous High-Contrast Ink Pill */}
        <button
          id="copyPrimaryBtn"
          type="button"
          disabled={!hasImage || copyPhase === 'copying'}
          onClick={onCopy}
          onPointerMove={(e) => {
            if (!hasImage || copyPhase === 'copying') return;
            const rect = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
            e.currentTarget.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
          }}
          className="cta-luminous inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-35 sm:px-4"
        >
          {copyPhase === 'copying' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : copyPhase === 'copied' ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>
            {copyPhase === 'copying'
              ? t.copyCopying
              : copyPhase === 'copied'
                ? t.copyCopied
                : t.copyIdle}
          </span>
        </button>

        {/* Inspector drawer toggle on narrow viewports */}
        <button
          type="button"
          aria-pressed={inspectorOpen}
          aria-label={t.inspectorToggle}
          onClick={onToggleInspector}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-ink)] transition-colors hover:bg-[var(--studio-subtle)] lg:hidden"
        >
          <PanelRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
