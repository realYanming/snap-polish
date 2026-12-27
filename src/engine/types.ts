export type CanvasRatioId = 'auto' | '1:1' | '4:5' | '16:9' | '9:16';

export type ExportScale = 1 | 2;

export type BackgroundType =
  | 'solid'
  | 'gradient'
  | 'image'
  | 'screenshotBlur'
  | 'ascii'
  | 'transparent';

export type SceneCategory =
  | 'minimal'
  | 'macos'
  | 'scenic'
  | 'editorial'
  | 'pixel'
  | 'ascii'
  | 'blur';

export type AsciiPatternId =
  | 'topographic'
  | 'terminal'
  | 'paper'
  | 'acid'
  | 'halftone';

export interface AsciiConfig {
  pattern: AsciiPatternId;
  bgColor: string;
  bgColorEnd: string;
  glyphColors: [string, string, string];
  charset: string;
  cellSize: number;
}

export type BackgroundSourceTab = 'presets' | 'blur' | 'upload' | 'color';

export type InspectorTab = 'scenes' | 'layout' | 'style';

export type AlignmentX = 'left' | 'center' | 'right';
export type AlignmentY = 'top' | 'center' | 'bottom';

export type Language = 'zh' | 'en';

export interface GradientStop {
  offset: number;
  color: string;
}

export interface RadialOverlay {
  cx: number; // 0..1
  cy: number; // 0..1
  radius: number; // 0..1 relative to max(width, height)
  stops: GradientStop[];
}

export interface GradientConfig {
  angle: number;
  stops: GradientStop[];
  radials?: RadialOverlay[];
}

export interface BackgroundState {
  type: BackgroundType;
  solidColor: string;
  gradient: GradientConfig;
  ascii: AsciiConfig;
  imageAssetPath: string | null; // relative path under public/
  customImageUrl: string | null; // local blob: URL
  customImageName: string | null;
  imagePixelated: boolean;
  blur: number; // 0..80
  brightness: number; // 0.4..1.5
  overlayColor: string;
  overlayOpacity: number; // 0..0.75
  zoom: number; // 1.0..2.0
  positionX: number; // 0..1
  positionY: number; // 0..1
}

export interface LayoutState {
  padding: number; // 0..220
  scale: number; // 0.5..1.15
  alignX: AlignmentX;
  alignY: AlignmentY;
}

export interface StyleState {
  frameRadius: number; // 0..80
  shotRadius: number; // 0..56
  shadow: number; // 0..90
  borderWidth: number; // 0..3
  borderColor: string;
}

export interface SceneState {
  canvas: {
    ratio: CanvasRatioId;
    exportScale: ExportScale;
  };
  background: BackgroundState;
  layout: LayoutState;
  style: StyleState;
  template: {
    id: string;
    modified: boolean;
  };
}

export interface ScenePreset {
  id: string;
  category: SceneCategory;
  nameZh: string;
  nameEn: string;
  thumbAssetPath?: string;
  previewCss?: string;
  isLightSurface?: boolean;
  background: Partial<BackgroundState> & { type: BackgroundType };
  layout?: Partial<LayoutState>;
  style?: Partial<StyleState>;
}

export interface CanvasMetrics {
  logicalWidth: number;
  logicalHeight: number;
  exportWidth: number;
  exportHeight: number;
  effectiveScale: number;
  wasClamped: boolean;
  shotRect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  ratioMismatch: boolean;
  recommendedRatio: CanvasRatioId;
  shotCoverage: number;
}
