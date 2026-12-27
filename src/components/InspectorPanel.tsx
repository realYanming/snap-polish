import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CUSTOM_GRADIENT_SWATCHES,
  CUSTOM_SOLID_SWATCHES,
  SCENE_PRESETS,
  resolvePublicAsset,
} from '../data/presets';
import { drawAsciiSurface } from '../engine/ascii';
import type { TranslationPack } from '../data/i18n';
import type {
  AlignmentX,
  AlignmentY,
  AsciiConfig,
  BackgroundSourceTab,
  BackgroundState,
  InspectorTab,
  Language,
  LayoutState,
  SceneCategory,
  ScenePreset,
  SceneState,
  StyleState,
} from '../engine/types';
import { RangeSlider } from './RangeSlider';

function AsciiThumbnail({ config }: { config: AsciiConfig }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawAsciiSurface(ctx, {
      config,
      width: canvas.width,
      height: canvas.height,
      logicalWidth: 640,
      logicalHeight: 400,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    });
  }, [config]);

  return (
    <canvas
      ref={ref}
      width={240}
      height={150}
      aria-hidden="true"
      className="h-full w-full object-cover"
    />
  );
}

interface InspectorPanelProps {
  t: TranslationPack;
  language: Language;
  state: SceneState;
  hasImage: boolean;
  shotPreviewUrl: string | null;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  sourceTab: BackgroundSourceTab;
  onSourceTabChange: (tab: BackgroundSourceTab) => void;
  onSelectPreset: (preset: ScenePreset) => void;
  onUpdateBackground: (patch: Partial<BackgroundState>) => void;
  onUpdateLayout: (patch: Partial<LayoutState>) => void;
  onUpdateStyle: (patch: Partial<StyleState>) => void;
  onUploadCustomBackground: (file: File) => void;
  onClearCustomBackground: () => void;
  onResetScene: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

type CategoryFilter = 'all' | Exclude<SceneCategory, 'blur'>;

const FOCAL_POINTS = [
  { x: 0, y: 0, label: 'TL' },
  { x: 0.5, y: 0, label: 'TC' },
  { x: 1, y: 0, label: 'TR' },
  { x: 0, y: 0.5, label: 'ML' },
  { x: 0.5, y: 0.5, label: 'C' },
  { x: 1, y: 0.5, label: 'MR' },
  { x: 0, y: 1, label: 'BL' },
  { x: 0.5, y: 1, label: 'BC' },
  { x: 1, y: 1, label: 'BR' },
];

export function InspectorPanel({
  t,
  language,
  state,
  hasImage,
  shotPreviewUrl,
  activeTab,
  onTabChange,
  sourceTab,
  onSourceTabChange,
  onSelectPreset,
  onUpdateBackground,
  onUpdateLayout,
  onUpdateStyle,
  onUploadCustomBackground,
  onClearCustomBackground,
  onResetScene,
  mobileOpen,
  onCloseMobile,
}: InspectorPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tabs: Array<{ id: InspectorTab; label: string }> = [
    { id: 'scenes', label: t.tabScenes },
    { id: 'layout', label: t.tabLayout },
    { id: 'style', label: t.tabStyle },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next =
        e.key === 'ArrowRight'
          ? (idx + 1) % tabs.length
          : (idx - 1 + tabs.length) % tabs.length;
      onTabChange(tabs[next].id);
      tabRefs.current[next]?.focus();
    }
  };

  const presetCatalog = SCENE_PRESETS.filter((p) => {
    if (p.category === 'blur') return false;
    if (categoryFilter === 'all') return true;
    return p.category === categoryFilter;
  });

  const blurPresets = SCENE_PRESETS.filter((p) => p.category === 'blur');

  const bgType = state.background.type;
  const supportsAdjust =
    bgType === 'image' || bgType === 'screenshotBlur' || bgType === 'ascii';
  const showFocalAndZoom =
    bgType === 'image' || bgType === 'screenshotBlur' || bgType === 'ascii';

  const gradStart = state.background.gradient.stops[0]?.color ?? '#3f3f46';
  const gradEnd =
    state.background.gradient.stops[state.background.gradient.stops.length - 1]
      ?.color ?? '#27272a';

  const panelContent = (
    <aside
      aria-label={t.inspectorToggle}
      className="flex h-full w-full flex-col border-l border-[var(--studio-border)] bg-[var(--studio-surface)] lg:w-[348px] lg:shrink-0"
    >
      {/* Fully Rounded Pill Segmented Task Tabs */}
      <div className="shrink-0 border-b border-[var(--studio-border)] px-3.5 py-3">
        <div
          role="tablist"
          aria-label={t.inspectorToggle}
          className="grid grid-cols-3 gap-1 rounded-full bg-[var(--studio-subtle)] p-1 ring-1 ring-[var(--studio-border)]"
        >
          {tabs.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`inspector-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`inspector-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                onClick={() => onTabChange(tab.id)}
                className={`rounded-full py-1.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)] shadow-xs'
                    : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="studio-scroll min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5">
        {/* ================= SCENES TAB ================= */}
        {activeTab === 'scenes' && (
          <div
            id="inspector-panel-scenes"
            role="tabpanel"
            aria-labelledby="inspector-tab-scenes"
            className="space-y-4"
          >
            {/* 4 Background Entry Points (Pill Bar) */}
            <div className="grid grid-cols-4 gap-1 rounded-full bg-[var(--studio-subtle)] p-1 ring-1 ring-[var(--studio-border)]">
              {(
                [
                  { id: 'presets', label: t.sourcePresets, icon: ImageIcon },
                  { id: 'blur', label: t.sourceAutoBlur, icon: Sparkles },
                  { id: 'upload', label: t.sourceUpload, icon: Upload },
                  { id: 'color', label: t.sourceColor, icon: Palette },
                ] as const
              ).map((src) => {
                const active = sourceTab === src.id;
                const Icon = src.icon;
                return (
                  <button
                    key={src.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSourceTabChange(src.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--studio-surface)] text-[var(--studio-ink)] shadow-xs ring-1 ring-[var(--studio-border)]'
                        : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="truncate px-1">{src.label}</span>
                  </button>
                );
              })}
            </div>

            {/* SOURCE 1: PRESETS */}
            {sourceTab === 'presets' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: t.catAll },
                      { id: 'minimal', label: t.catMinimal },
                      { id: 'macos', label: t.catMacos },
                      { id: 'scenic', label: t.catScenic },
                      { id: 'editorial', label: t.catEditorial },
                      { id: 'pixel', label: t.catPixel },
                      { id: 'ascii', label: t.catAscii },
                    ] as const
                  ).map((cat) => {
                    const active = categoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                            : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)] hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {presetCatalog.map((preset) => {
                    const isActive =
                      state.template.id === preset.id &&
                      !(
                        state.background.type === 'image' &&
                        state.background.customImageUrl &&
                        !state.background.imageAssetPath
                      );
                    const name = language === 'zh' ? preset.nameZh : preset.nameEn;
                    const isTrans = preset.background.type === 'transparent';

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectPreset(preset)}
                        className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                          isActive
                            ? 'border-2 border-[var(--studio-ink)] shadow-sm'
                            : 'border-[var(--studio-border)] hover:border-[var(--studio-border-strong)]'
                        }`}
                      >
                        <div
                          className={`relative aspect-[16/10] w-full overflow-hidden ${
                            isTrans ? 'canvas-checkerboard' : ''
                          }`}
                          style={
                            !preset.thumbAssetPath && preset.previewCss
                              ? { background: preset.previewCss }
                              : undefined
                          }
                        >
                          {preset.thumbAssetPath && (
                            <img
                              src={resolvePublicAsset(preset.thumbAssetPath)}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover"
                              style={
                                preset.background.imagePixelated
                                  ? { imageRendering: 'pixelated' }
                                  : undefined
                              }
                            />
                          )}

                          {preset.background.type === 'ascii' && preset.background.ascii && (
                            <AsciiThumbnail config={preset.background.ascii} />
                          )}

                          {/* Miniature mock screenshot window to communicate finished output */}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 py-3"
                          >
                            <div
                              className={`h-full w-full rounded-md border shadow-md ${
                                preset.isLightSurface
                                  ? 'border-black/15 bg-white/80'
                                  : 'border-white/25 bg-zinc-950/65'
                              }`}
                            >
                              <div className="flex gap-0.5 px-1.5 pt-1">
                                <span className="h-1 w-1 rounded-full bg-current opacity-35" />
                                <span className="h-1 w-1 rounded-full bg-current opacity-35" />
                                <span className="h-1 w-1 rounded-full bg-current opacity-35" />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between bg-[var(--studio-surface)] px-2.5 py-2">
                          <span className="truncate text-[11px] font-semibold text-[var(--studio-ink)]">
                            {name}
                          </span>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--studio-ink)]"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SOURCE 2: AUTO BLUR */}
            {sourceTab === 'blur' && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[var(--studio-muted)]">
                  {t.autoBlurNote}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {blurPresets.map((preset) => {
                    const isActive = state.template.id === preset.id;
                    const name = language === 'zh' ? preset.nameZh : preset.nameEn;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectPreset(preset)}
                        className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors ${
                          isActive
                            ? 'border-2 border-[var(--studio-ink)] bg-[var(--studio-subtle)]'
                            : 'border-[var(--studio-border)] bg-[var(--studio-surface)] hover:border-[var(--studio-border-strong)]'
                        }`}
                      >
                        <div
                          className="relative h-12 w-18 shrink-0 overflow-hidden rounded-xl border border-[var(--studio-border)]"
                          style={{ background: preset.previewCss }}
                        >
                          {shotPreviewUrl && (
                            <img
                              src={shotPreviewUrl}
                              alt=""
                              className="h-full w-full scale-125 object-cover blur-sm"
                              style={{
                                filter: `blur(4px) brightness(${preset.background.brightness ?? 1})`,
                              }}
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0"
                            style={{
                              backgroundColor: preset.background.overlayColor,
                              opacity: preset.background.overlayOpacity ?? 0,
                            }}
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-2 rounded-[4px] border border-white/25 bg-zinc-900/75"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[var(--studio-ink)]">
                            {name}
                          </div>
                          <div className="font-mono-num mt-0.5 text-[11px] text-[var(--studio-muted)]">
                            Blur {preset.background.blur} ·{' '}
                            {Math.round((preset.background.brightness ?? 1) * 100)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SOURCE 3: CUSTOM LOCAL IMAGE UPLOAD */}
            {sourceTab === 'upload' && (
              <div className="space-y-3">
                <input
                  ref={bgFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadCustomBackground(file);
                    e.target.value = '';
                  }}
                />
                <div className="rounded-3xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] p-4">
                  <div className="text-xs font-semibold text-[var(--studio-ink)]">
                    {t.uploadBgTitle}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--studio-muted)]">
                    {t.uploadBgDesc}
                  </p>

                  {state.background.customImageUrl && (
                    <div className="mt-3 overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)]">
                      <img
                        src={state.background.customImageUrl}
                        alt={state.background.customImageName ?? 'Custom background'}
                        className="aspect-[16/9] w-full object-cover"
                      />
                      <div className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="truncate text-[11px] font-medium text-[var(--studio-ink)]">
                          {state.background.customImageName || 'local-image'}
                        </span>
                        <button
                          type="button"
                          onClick={onClearCustomBackground}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--studio-muted)] hover:bg-[var(--studio-subtle)] hover:text-[var(--studio-ink)]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>{t.uploadBgClear}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => bgFileInputRef.current?.click()}
                    className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-full bg-[var(--studio-ink)] text-xs font-semibold text-[var(--studio-ink-inv)] transition-colors hover:bg-[var(--studio-ink-hover)]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {state.background.customImageUrl
                        ? t.uploadBgReplace
                        : t.uploadBgBtn}
                    </span>
                  </button>

                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[var(--studio-muted)]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.uploadBgPrivacy}</span>
                  </p>
                </div>
              </div>
            )}

            {/* SOURCE 4: COLOR / GRADIENT / TRANSPARENT */}
            {sourceTab === 'color' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--studio-subtle)] p-1 ring-1 ring-[var(--studio-border)]">
                  {(
                    [
                      { id: 'solid', label: t.colorModeSolid },
                      { id: 'gradient', label: t.colorModeGradient },
                      { id: 'transparent', label: t.colorModeTransparent },
                    ] as const
                  ).map((mode) => {
                    const active = state.background.type === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          if (mode.id === 'solid') {
                            onUpdateBackground({ type: 'solid' });
                          } else if (mode.id === 'gradient') {
                            onUpdateBackground({
                              type: 'gradient',
                              gradient: {
                                angle: state.background.gradient.angle,
                                stops: [
                                  { offset: 0, color: gradStart },
                                  { offset: 1, color: gradEnd },
                                ],
                              },
                            });
                          } else {
                            onUpdateBackground({ type: 'transparent' });
                          }
                        }}
                        className={`rounded-full py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                            : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>

                {state.background.type === 'solid' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-6 gap-2">
                      {CUSTOM_SOLID_SWATCHES.map((hex) => {
                        const active =
                          state.background.solidColor.toLowerCase() ===
                          hex.toLowerCase();
                        return (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`${t.colorSolidLabel} ${hex}`}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdateBackground({
                                type: 'solid',
                                solidColor: hex,
                              })
                            }
                            className={`h-8 rounded-full border transition-transform ${
                              active
                                ? 'scale-105 border-2 border-[var(--studio-ink)] ring-2 ring-[var(--studio-ink)]/25'
                                : 'border-[var(--studio-border-strong)] hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] px-3.5 py-2.5">
                      <label
                        htmlFor="customSolidPicker"
                        className="text-xs font-medium text-[var(--studio-ink)]"
                      >
                        {t.colorSolidLabel}
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] uppercase text-[var(--studio-muted)]">
                          {state.background.solidColor}
                        </span>
                        <input
                          id="customSolidPicker"
                          type="color"
                          value={state.background.solidColor}
                          onChange={(e) =>
                            onUpdateBackground({
                              type: 'solid',
                              solidColor: e.target.value,
                            })
                          }
                          className="h-6 w-8 cursor-pointer rounded-full border border-[var(--studio-border-strong)] bg-transparent"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {state.background.type === 'gradient' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      {CUSTOM_GRADIENT_SWATCHES.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          aria-label={`Gradient ${g.id}`}
                          onClick={() =>
                            onUpdateBackground({
                              type: 'gradient',
                              gradient: {
                                angle: g.angle,
                                stops: [
                                  { offset: 0, color: g.start },
                                  { offset: 1, color: g.end },
                                ],
                              },
                            })
                          }
                          className="h-9 rounded-2xl border border-[var(--studio-border-strong)] transition-transform hover:scale-[1.03]"
                          style={{
                            background: `linear-gradient(${g.angle}deg, ${g.start}, ${g.end})`,
                          }}
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center justify-between rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] px-3 py-2">
                        <label
                          htmlFor="gradStartPicker"
                          className="text-xs font-medium text-[var(--studio-ink)]"
                        >
                          {t.colorStartLabel}
                        </label>
                        <input
                          id="gradStartPicker"
                          type="color"
                          value={gradStart}
                          onChange={(e) =>
                            onUpdateBackground({
                              type: 'gradient',
                              gradient: {
                                angle: state.background.gradient.angle,
                                stops: [
                                  { offset: 0, color: e.target.value },
                                  { offset: 1, color: gradEnd },
                                ],
                              },
                            })
                          }
                          className="h-6 w-7 cursor-pointer rounded-full border border-[var(--studio-border-strong)] bg-transparent"
                        />
                      </div>
                      <div className="flex items-center justify-between rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] px-3 py-2">
                        <label
                          htmlFor="gradEndPicker"
                          className="text-xs font-medium text-[var(--studio-ink)]"
                        >
                          {t.colorEndLabel}
                        </label>
                        <input
                          id="gradEndPicker"
                          type="color"
                          value={gradEnd}
                          onChange={(e) =>
                            onUpdateBackground({
                              type: 'gradient',
                              gradient: {
                                angle: state.background.gradient.angle,
                                stops: [
                                  { offset: 0, color: gradStart },
                                  { offset: 1, color: e.target.value },
                                ],
                              },
                            })
                          }
                          className="h-6 w-7 cursor-pointer rounded-full border border-[var(--studio-border-strong)] bg-transparent"
                        />
                      </div>
                    </div>

                    <RangeSlider
                      label={t.colorAngleLabel}
                      min={0}
                      max={360}
                      value={state.background.gradient.angle}
                      displayValue={`${state.background.gradient.angle}°`}
                      onChange={(angle) =>
                        onUpdateBackground({
                          type: 'gradient',
                          gradient: {
                            ...state.background.gradient,
                            angle,
                          },
                        })
                      }
                    />
                  </div>
                )}

                {state.background.type === 'transparent' && (
                  <p className="rounded-3xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] p-3.5 text-xs leading-relaxed text-[var(--studio-muted)]">
                    {t.transparentDesc}
                  </p>
                )}
              </div>
            )}

            {/* Collapsible Adjust Section (Rounded-3xl Container, Progressive Disclosure) */}
            {supportsAdjust && (
              <div className="rounded-3xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] p-3.5">
                <button
                  type="button"
                  aria-expanded={adjustOpen}
                  onClick={() => setAdjustOpen((v) => !v)}
                  className="flex w-full items-center justify-between rounded-full text-xs font-semibold text-[var(--studio-ink)]"
                >
                  <span>{t.adjustHeading}</span>
                  {adjustOpen ? (
                    <ChevronDown className="h-4 w-4 text-[var(--studio-muted)]" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-[var(--studio-muted)]" aria-hidden="true" />
                  )}
                </button>

                {adjustOpen && (
                  <div className="mt-3.5 space-y-3.5 border-t border-[var(--studio-border)] pt-3.5">
                    <RangeSlider
                      label={t.blurLabel}
                      min={0}
                      max={80}
                      value={state.background.blur}
                      displayValue={`${state.background.blur}px`}
                      onChange={(blur) => onUpdateBackground({ blur })}
                    />

                    <RangeSlider
                      label={t.brightnessLabel}
                      min={40}
                      max={150}
                      value={Math.round(state.background.brightness * 100)}
                      displayValue={`${Math.round(state.background.brightness * 100)}%`}
                      onChange={(v) =>
                        onUpdateBackground({ brightness: v / 100 })
                      }
                    />

                    <div className="space-y-2">
                      <RangeSlider
                        label={t.overlayLabel}
                        min={0}
                        max={70}
                        value={Math.round(state.background.overlayOpacity * 100)}
                        displayValue={`${Math.round(state.background.overlayOpacity * 100)}%`}
                        onChange={(v) =>
                          onUpdateBackground({ overlayOpacity: v / 100 })
                        }
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          aria-pressed={state.background.overlayColor !== '#ffffff'}
                          onClick={() =>
                            onUpdateBackground({ overlayColor: '#000000' })
                          }
                          className={`rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            state.background.overlayColor !== '#ffffff'
                              ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                              : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                          }`}
                        >
                          {t.overlayTintDark}
                        </button>
                        <button
                          type="button"
                          aria-pressed={state.background.overlayColor === '#ffffff'}
                          onClick={() =>
                            onUpdateBackground({ overlayColor: '#ffffff' })
                          }
                          className={`rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            state.background.overlayColor === '#ffffff'
                              ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                              : 'border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                          }`}
                        >
                          {t.overlayTintLight}
                        </button>
                      </div>
                    </div>

                    {showFocalAndZoom && (
                      <>
                        <RangeSlider
                          label={t.zoomLabel}
                          min={100}
                          max={200}
                          value={Math.round(state.background.zoom * 100)}
                          displayValue={`${Math.round(state.background.zoom * 100)}%`}
                          onChange={(v) => onUpdateBackground({ zoom: v / 100 })}
                        />

                        <div className="space-y-1.5">
                          <span className="block text-xs font-medium text-[var(--studio-ink)]">
                            {t.focalPointLabel}
                          </span>
                          <div className="grid w-28 grid-cols-3 gap-1 rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-1.5">
                            {FOCAL_POINTS.map((fp) => {
                              const active =
                                Math.abs(state.background.positionX - fp.x) < 0.05 &&
                                Math.abs(state.background.positionY - fp.y) < 0.05;
                              return (
                                <button
                                  key={fp.label}
                                  type="button"
                                  aria-label={`${t.focalPointLabel} ${fp.label}`}
                                  aria-pressed={active}
                                  onClick={() =>
                                    onUpdateBackground({
                                      positionX: fp.x,
                                      positionY: fp.y,
                                    })
                                  }
                                  className={`flex h-6 items-center justify-center rounded-full transition-colors ${
                                    active
                                      ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                                      : 'bg-[var(--studio-subtle)] text-[var(--studio-muted)] hover:bg-[var(--studio-hover)]'
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rounded-full bg-current"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= LAYOUT TAB ================= */}
        {activeTab === 'layout' && (
          <div
            id="inspector-panel-layout"
            role="tabpanel"
            aria-labelledby="inspector-tab-layout"
            className="space-y-5"
          >
            <RangeSlider
              label={t.paddingLabel}
              min={0}
              max={220}
              value={state.layout.padding}
              displayValue={`${state.layout.padding}px`}
              onChange={(padding) => onUpdateLayout({ padding })}
            />

            <RangeSlider
              label={t.shotScaleLabel}
              min={50}
              max={115}
              value={Math.round(state.layout.scale * 100)}
              displayValue={`${Math.round(state.layout.scale * 100)}%`}
              onChange={(v) => onUpdateLayout({ scale: v / 100 })}
            />

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--studio-ink)]">
                {t.alignHLabel}
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--studio-subtle)] p-1 ring-1 ring-[var(--studio-border)]">
                {(
                  [
                    { id: 'left', label: t.alignLeft },
                    { id: 'center', label: t.alignCenter },
                    { id: 'right', label: t.alignRight },
                  ] as Array<{ id: AlignmentX; label: string }>
                ).map((item) => {
                  const active = state.layout.alignX === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateLayout({ alignX: item.id })}
                      className={`rounded-full py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                          : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--studio-ink)]">
                {t.alignVLabel}
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--studio-subtle)] p-1 ring-1 ring-[var(--studio-border)]">
                {(
                  [
                    { id: 'top', label: t.alignTop },
                    { id: 'center', label: t.alignMiddle },
                    { id: 'bottom', label: t.alignBottom },
                  ] as Array<{ id: AlignmentY; label: string }>
                ).map((item) => {
                  const active = state.layout.alignY === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateLayout({ alignY: item.id })}
                      className={`rounded-full py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--studio-ink)] text-[var(--studio-ink-inv)]'
                          : 'text-[var(--studio-muted)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="rounded-3xl border border-[var(--studio-border)] bg-[var(--studio-subtle)] p-3.5 text-[11px] leading-relaxed text-[var(--studio-muted)]">
              {t.canvasRatioNote}
            </p>
          </div>
        )}

        {/* ================= STYLE TAB ================= */}
        {activeTab === 'style' && (
          <div
            id="inspector-panel-style"
            role="tabpanel"
            aria-labelledby="inspector-tab-style"
            className="space-y-5"
          >
            <RangeSlider
              label={t.frameRadiusLabel}
              min={0}
              max={80}
              value={state.style.frameRadius}
              displayValue={`${state.style.frameRadius}px`}
              disabled={state.background.type === 'transparent'}
              onChange={(frameRadius) => onUpdateStyle({ frameRadius })}
            />

            <RangeSlider
              label={t.shotRadiusLabel}
              min={0}
              max={56}
              value={state.style.shotRadius}
              displayValue={`${state.style.shotRadius}px`}
              onChange={(shotRadius) => onUpdateStyle({ shotRadius })}
            />

            <RangeSlider
              label={t.shadowLabel}
              min={0}
              max={90}
              value={state.style.shadow}
              displayValue={`${state.style.shadow}`}
              onChange={(shadow) => onUpdateStyle({ shadow })}
            />

            <RangeSlider
              label={t.borderLabel}
              min={0}
              max={3}
              step={0.5}
              value={state.style.borderWidth}
              displayValue={`${state.style.borderWidth}px`}
              onChange={(borderWidth) => onUpdateStyle({ borderWidth })}
            />
          </div>
        )}
      </div>

      {/* Inspector Footer: Modified pill & restrained Reset pill (keeps Canvas Ratio) */}
      <div className="flex shrink-0 items-center justify-between border-t border-[var(--studio-border)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          {state.template.modified && (
            <span className="rounded-full bg-[var(--studio-subtle)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--studio-ink)] ring-1 ring-[var(--studio-border)]">
              {t.modifiedBadge}
            </span>
          )}
          {!hasImage && !state.template.modified && (
            <span className="text-[11px] font-medium text-[var(--studio-faint)]">
              {t.brandName} V2
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onResetScene}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-xs font-medium text-[var(--studio-muted)] transition-colors hover:border-[var(--studio-border-strong)] hover:bg-[var(--studio-subtle)] hover:text-[var(--studio-ink)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.resetScene}</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent inspector */}
      <div className="hidden h-full lg:flex">{panelContent}</div>

      {/* Narrow / mobile bottom sheet overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/50 backdrop-blur-xs lg:hidden">
          <button
            type="button"
            aria-label="Close inspector"
            onClick={onCloseMobile}
            className="flex-1"
          />
          <div className="h-[70vh] w-full overflow-hidden rounded-t-3xl border-t border-[var(--studio-border)] bg-[var(--studio-surface)] shadow-[var(--studio-shadow)]">
            {panelContent}
          </div>
        </div>
      )}
    </>
  );
}
