import { useCallback, useEffect, useRef, useState } from 'react';
import { InspectorPanel } from './components/InspectorPanel';
import { TopBar, type StudioTheme } from './components/TopBar';
import { WorkspaceCanvas } from './components/WorkspaceCanvas';
import {
  UI_TEXT,
  getSavedLanguage,
  saveLanguage,
  type TranslationPack,
} from './data/i18n';
import {
  DEFAULT_PRESET_ID,
  buildStateFromPreset,
  createInitialSceneState,
  getPresetById,
  resolvePublicAsset,
} from './data/presets';
import {
  copySceneToClipboard,
  exportSceneToPngBlob,
  triggerPngDownload,
} from './engine/export';
import { trackEvent } from './utils/analytics';
import type {
  BackgroundSourceTab,
  BackgroundState,
  CanvasMetrics,
  CanvasRatioId,
  ExportScale,
  InspectorTab,
  Language,
  LayoutState,
  ScenePreset,
  SceneState,
  StyleState,
} from './engine/types';

type StatusTone = 'default' | 'success' | 'error';

const THEME_STORAGE_KEY = 'snap_polish_theme';

function getSavedTheme(): StudioTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return 'light';
}

export function App() {
  const [language, setLanguage] = useState<Language>(() => getSavedLanguage());
  const [theme, setTheme] = useState<StudioTheme>(() => getSavedTheme());
  const [scene, setScene] = useState<SceneState>(() => createInitialSceneState());

  const [shotImage, setShotImage] = useState<HTMLImageElement | null>(null);
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgImageVersion, setBgImageVersion] = useState(0);

  const [activeTab, setActiveTab] = useState<InspectorTab>('scenes');
  const [sourceTab, setSourceTab] = useState<BackgroundSourceTab>('presets');
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [metrics, setMetrics] = useState<CanvasMetrics | null>(null);
  const [previewZoomPercent, setPreviewZoomPercent] = useState<number | null>(null);
  const [copyPhase, setCopyPhase] = useState<'idle' | 'copying' | 'copied'>('idle');
  const [isExporting, setIsExporting] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [statusKey, setStatusKey] = useState<keyof TranslationPack>('statusWaiting');
  const [statusTone, setStatusTone] = useState<StatusTone>('default');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const shotUrlRef = useRef<string | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const dragDepthRef = useRef(0);

  const t = UI_TEXT[language];

  // Keep document title and html lang attribute synchronized
  useEffect(() => {
    document.title = t.documentTitle;
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    saveLanguage(language);
  }, [language, t.documentTitle]);

  // Keep Light / Dark Studio theme synchronized and persisted
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  // Cleanup any allocated blob URLs on unmount
  useEffect(() => {
    return () => {
      if (shotUrlRef.current) URL.revokeObjectURL(shotUrlRef.current);
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const announce = useCallback((key: keyof TranslationPack, tone: StatusTone = 'default') => {
    setStatusKey(key);
    setStatusTone(tone);
  }, []);

  // Load foreground screenshot file (paste, drag-drop, or upload)
  const loadScreenshotFile = useCallback(
    (file: File | null | undefined) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        announce('statusOnlyImage', 'error');
        return;
      }

      const nextUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (shotUrlRef.current) {
          URL.revokeObjectURL(shotUrlRef.current);
        }
        shotUrlRef.current = nextUrl;
        setShotUrl(nextUrl);
        setShotImage(img);
        announce('statusImageLoaded', 'default');
        trackEvent('event/import-image', 'Import Image');
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        announce('statusImageLoadFailed', 'error');
      };
      img.src = nextUrl;
    },
    [announce]
  );

  // Load same-origin preset or local custom background image whenever background source changes
  const activeBgSrc =
    scene.background.type === 'image'
      ? scene.background.imageAssetPath
        ? resolvePublicAsset(scene.background.imageAssetPath)
        : scene.background.customImageUrl
      : null;

  useEffect(() => {
    if (!activeBgSrc) {
      setBgImage(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      setBgImage(img);
      setBgImageVersion((v) => v + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      announce('statusBgLoadFailed', 'error');
    };
    img.src = activeBgSrc;

    return () => {
      cancelled = true;
    };
  }, [activeBgSrc, announce]);

  // Global Cmd/Ctrl+V paste listener
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            loadScreenshotFile(file);
          }
          return;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadScreenshotFile]);

  // Global drag & drop screenshot import
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingOver(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDraggingOver(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingOver(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) loadScreenshotFile(file);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [loadScreenshotFile]);

  const handleLanguageChange = useCallback((nextLanguage: Language) => {
    setLanguage(nextLanguage);
    trackEvent('event/switch-language', 'Switch Language');
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    trackEvent('event/toggle-theme', 'Toggle Theme');
  }, []);

  const handleSelectPreset = useCallback((preset: ScenePreset) => {
    setScene((prev) =>
      buildStateFromPreset(preset, prev.canvas, {
        url: prev.background.customImageUrl,
        name: prev.background.customImageName,
      })
    );
    trackEvent('event/select-preset', 'Select Preset');
  }, []);

  const handleUpdateBackground = useCallback((patch: Partial<BackgroundState>) => {
    setScene((prev) => ({
      ...prev,
      background: {
        ...prev.background,
        ...patch,
      },
      template: {
        ...prev.template,
        modified: true,
      },
    }));
  }, []);

  const handleUpdateLayout = useCallback((patch: Partial<LayoutState>) => {
    setScene((prev) => ({
      ...prev,
      layout: {
        ...prev.layout,
        ...patch,
      },
      template: {
        ...prev.template,
        modified: true,
      },
    }));
  }, []);

  const handleUpdateStyle = useCallback((patch: Partial<StyleState>) => {
    setScene((prev) => ({
      ...prev,
      style: {
        ...prev.style,
        ...patch,
      },
      template: {
        ...prev.template,
        modified: true,
      },
    }));
  }, []);

  const handleRatioChange = useCallback((ratio: CanvasRatioId) => {
    setScene((prev) => ({
      ...prev,
      canvas: {
        ...prev.canvas,
        ratio,
      },
    }));
    trackEvent('event/change-ratio', 'Change Canvas Ratio');
  }, []);

  const handleExportScaleChange = useCallback((exportScale: ExportScale) => {
    setScene((prev) => ({
      ...prev,
      canvas: {
        ...prev.canvas,
        exportScale,
      },
    }));
    trackEvent('event/change-export-scale', 'Change Export Scale');
  }, []);

  const handleUploadCustomBackground = useCallback(
    (file: File) => {
      if (!file.type || !file.type.startsWith('image/')) {
        announce('statusOnlyImage', 'error');
        return;
      }

      const nextUrl = URL.createObjectURL(file);
      if (customBgUrlRef.current) {
        URL.revokeObjectURL(customBgUrlRef.current);
      }
      customBgUrlRef.current = nextUrl;

      setScene((prev) => ({
        ...prev,
        background: {
          ...prev.background,
          type: 'image',
          imageAssetPath: null,
          customImageUrl: nextUrl,
          customImageName: file.name,
          imagePixelated: false,
          blur: 0,
          brightness: 1,
          overlayColor: '#000000',
          overlayOpacity: 0.04,
          zoom: 1,
          positionX: 0.5,
          positionY: 0.5,
        },
        template: {
          ...prev.template,
          modified: true,
        },
      }));
      announce('statusBgUploaded', 'success');
      trackEvent('event/upload-background', 'Upload Custom Background');
    },
    [announce]
  );

  const handleClearCustomBackground = useCallback(() => {
    if (customBgUrlRef.current) {
      URL.revokeObjectURL(customBgUrlRef.current);
      customBgUrlRef.current = null;
    }
    const fallback = getPresetById(DEFAULT_PRESET_ID);
    setScene((prev) => buildStateFromPreset(fallback, prev.canvas));
    setSourceTab('presets');
  }, []);

  const handleResetScene = useCallback(() => {
    setScene((prev) => {
      const currentPreset = getPresetById(prev.template.id);
      return buildStateFromPreset(currentPreset, prev.canvas, {
        url: prev.background.customImageUrl,
        name: prev.background.customImageName,
      });
    });
    announce('statusResetDone', 'success');
    trackEvent('event/reset-scene', 'Reset Scene');
  }, [announce]);

  const handleMetricsUpdate = useCallback(
    (nextMetrics: CanvasMetrics | null, zoomPct: number | null) => {
      setMetrics(nextMetrics);
      setPreviewZoomPercent(zoomPct);
    },
    []
  );

  const handleCopy = useCallback(() => {
    if (!shotImage) return;

    setCopyPhase('copying');
    announce('statusRendering', 'default');

    void copySceneToClipboard(async () => {
      const { blob } = await exportSceneToPngBlob(shotImage, bgImage, scene);
      return blob;
    })
      .then(() => {
        setCopyPhase('copied');
        announce('statusCopied', 'success');
        trackEvent('event/copy-image', 'Copy Image');
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => {
          setCopyPhase('idle');
        }, 1400);
      })
      .catch((error: unknown) => {
        setCopyPhase('idle');
        const errName = error instanceof Error ? error.name : '';
        const errMsg = error instanceof Error ? error.message : '';
        const unsupported =
          errMsg === 'ERR_COPY_UNSUPPORTED' ||
          errName === 'NotAllowedError' ||
          errName === 'SecurityError' ||
          errName === 'DataError';
        announce(unsupported ? 'statusCopyUnsupported' : 'statusCopyFailed', 'error');
      });
  }, [shotImage, bgImage, scene, announce]);

  const handleDownload = useCallback(
    async (scaleOverride?: ExportScale) => {
      if (!shotImage) return;

      setIsExporting(true);
      announce('statusExporting', 'default');

      try {
        const exportState: SceneState = scaleOverride
          ? { ...scene, canvas: { ...scene.canvas, exportScale: scaleOverride } }
          : scene;
        const { blob } = await exportSceneToPngBlob(shotImage, bgImage, exportState);
        triggerPngDownload(blob, `snap-polish-${Date.now()}.png`);
        announce('statusDownloadStarted', 'success');
        trackEvent('event/export-image', 'Export Image');
      } catch {
        announce('statusDownloadFailed', 'error');
      } finally {
        setIsExporting(false);
      }
    },
    [shotImage, bgImage, scene, announce]
  );

  const statusToneStyle =
    statusTone === 'error'
      ? { color: 'var(--studio-status-error)' }
      : statusTone === 'success'
        ? { color: 'var(--studio-status-success)' }
        : { color: 'var(--studio-muted)' };

  const statusText = String(t[statusKey] ?? '');

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--studio-canvas)] text-[var(--studio-ink)]">
      <input
        ref={fileInputRef}
        id="screenshotFileInput"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadScreenshotFile(file);
          e.target.value = '';
        }}
      />

      <TopBar
        t={t}
        language={language}
        onLanguageChange={handleLanguageChange}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        state={scene}
        hasImage={Boolean(shotImage)}
        shotNaturalSize={
          shotImage
            ? { width: shotImage.naturalWidth, height: shotImage.naturalHeight }
            : null
        }
        metrics={metrics}
        previewZoomPercent={previewZoomPercent}
        copyPhase={copyPhase}
        isExporting={isExporting}
        onUploadClick={() => fileInputRef.current?.click()}
        onRatioChange={handleRatioChange}
        onExportScaleChange={handleExportScaleChange}
        onCopy={handleCopy}
        onDownload={handleDownload}
        inspectorOpen={mobileInspectorOpen}
        onToggleInspector={() => setMobileInspectorOpen((v) => !v)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkspaceCanvas
          t={t}
          state={scene}
          shotImage={shotImage}
          bgImage={bgImage}
          bgImageVersion={bgImageVersion}
          isDraggingOver={isDraggingOver}
          onUploadClick={() => fileInputRef.current?.click()}
          onMetricsUpdate={handleMetricsUpdate}
          onSwitchRatio={handleRatioChange}
        />

        <InspectorPanel
          t={t}
          language={language}
          state={scene}
          hasImage={Boolean(shotImage)}
          shotPreviewUrl={shotUrl}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          sourceTab={sourceTab}
          onSourceTabChange={setSourceTab}
          onSelectPreset={handleSelectPreset}
          onUpdateBackground={handleUpdateBackground}
          onUpdateLayout={handleUpdateLayout}
          onUpdateStyle={handleUpdateStyle}
          onUploadCustomBackground={handleUploadCustomBackground}
          onClearCustomBackground={handleClearCustomBackground}
          onResetScene={handleResetScene}
          mobileOpen={mobileInspectorOpen}
          onCloseMobile={() => setMobileInspectorOpen(false)}
        />
      </div>

      {/* Compact Studio Status & Attribution Footer */}
      <footer className="flex h-9 shrink-0 items-center justify-between gap-4 border-t border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 text-[11px] sm:px-4">
        <p
          role="status"
          aria-live="polite"
          style={statusToneStyle}
          className="truncate font-medium"
        >
          {statusText}
        </p>

        <div className="flex shrink-0 items-center gap-3 text-[var(--studio-muted)]">
          <a
            href="https://github.com/realYanming/snap-polish"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full transition-colors hover:text-[var(--studio-ink)]"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 fill-current">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
            <span>{t.githubLabel}</span>
          </a>
          <span aria-hidden="true" className="opacity-25">
            |
          </span>
          <a
            href="https://x.com/realYanming"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full transition-colors hover:text-[var(--studio-ink)]"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3 w-3 fill-current">
              <path d="M13.6823 10.6218L20.2391 3H18.6854L12.9921 9.61788L8.44486 3H3.2002L10.0765 13.0074L3.2002 21H4.75404L10.7663 14.0113L15.5685 21H20.8131L13.6819 10.6218H13.6823ZM11.5541 13.0956L10.8574 12.0991L5.31391 4.16971H7.70053L12.1742 10.5689L12.8709 11.5655L18.6861 19.8835H16.2995L11.5541 13.096V13.0956Z" />
            </svg>
            <span>{t.authorLabel}</span>
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
