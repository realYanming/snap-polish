import type {
  BackgroundState,
  LayoutState,
  ScenePreset,
  SceneState,
  StyleState,
} from '../engine/types';

export function resolvePublicAsset(relativePath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${normalizedPath}`;
}

export const BASE_BACKGROUND: BackgroundState = {
  type: 'gradient',
  solidColor: '#27272a',
  gradient: {
    angle: 135,
    stops: [
      { offset: 0, color: '#3f3f46' },
      { offset: 1, color: '#27272a' },
    ],
  },
  ascii: {
    pattern: 'topographic',
    bgColor: '#0e1116',
    bgColorEnd: '#141923',
    glyphColors: ['#2a3444', '#526885', '#93c5fd'],
    charset: ' .:-=+*#%@',
    cellSize: 18,
  },
  imageAssetPath: null,
  customImageUrl: null,
  customImageName: null,
  imagePixelated: false,
  blur: 0,
  brightness: 1,
  overlayColor: '#000000',
  overlayOpacity: 0,
  zoom: 1,
  positionX: 0.5,
  positionY: 0.5,
};

export const BASE_LAYOUT: LayoutState = {
  padding: 72,
  scale: 1,
  alignX: 'center',
  alignY: 'center',
};

export const BASE_STYLE: StyleState = {
  frameRadius: 20,
  shotRadius: 12,
  shadow: 40,
  borderWidth: 1,
  borderColor: 'rgba(255, 255, 255, 0.14)',
};

export const DEFAULT_PRESET_ID = 'graphite';

export const SCENE_PRESETS: readonly ScenePreset[] = [
  // ---------- MINIMAL STUDIO (All 9 legacy presets preserved + upgraded) ----------
  {
    id: 'graphite',
    category: 'minimal',
    nameZh: '石墨棚拍',
    nameEn: 'Graphite',
    previewCss: 'linear-gradient(135deg, #3f3f46 0%, #27272a 100%)',
    background: {
      type: 'gradient',
      gradient: {
        angle: 135,
        stops: [
          { offset: 0, color: '#3f3f46' },
          { offset: 1, color: '#27272a' },
        ],
      },
    },
    style: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  },
  {
    id: 'midnight',
    category: 'minimal',
    nameZh: '午夜深蓝',
    nameEn: 'Midnight',
    previewCss: 'linear-gradient(140deg, #111827 0%, #1f2937 48%, #0f172a 100%)',
    background: {
      type: 'gradient',
      gradient: {
        angle: 140,
        stops: [
          { offset: 0, color: '#111827' },
          { offset: 0.48, color: '#1f2937' },
          { offset: 1, color: '#0f172a' },
        ],
      },
    },
    style: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  },
  {
    id: 'macDark',
    category: 'minimal',
    nameZh: 'macOS 深灰',
    nameEn: 'macOS Dark',
    previewCss: '#3a3a3c',
    background: {
      type: 'solid',
      solidColor: '#3a3a3c',
    },
    style: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  },
  {
    id: 'macLight',
    category: 'minimal',
    nameZh: 'macOS 浅灰',
    nameEn: 'macOS Light',
    previewCss: '#d1d5db',
    isLightSurface: true,
    background: {
      type: 'solid',
      solidColor: '#d1d5db',
    },
    style: { borderWidth: 1, borderColor: 'rgba(15,23,42,0.12)' },
  },
  {
    id: 'liquidAurora',
    category: 'minimal',
    nameZh: '液态极光',
    nameEn: 'Liquid Aurora',
    previewCss:
      'radial-gradient(circle at 12% 18%, #67e8f9 0%, rgba(103, 232, 249, 0.22) 26%, transparent 50%), radial-gradient(circle at 80% 8%, #a78bfa 0%, rgba(167, 139, 250, 0.3) 28%, transparent 52%), linear-gradient(135deg, #0f172a 0%, #0b1d3a 45%, #111827 100%)',
    background: {
      type: 'gradient',
      gradient: {
        angle: 135,
        stops: [
          { offset: 0, color: '#0f172a' },
          { offset: 0.45, color: '#0b1d3a' },
          { offset: 1, color: '#111827' },
        ],
        radials: [
          {
            cx: 0.8,
            cy: 0.08,
            radius: 0.52,
            stops: [
              { offset: 0, color: '#a78bfa' },
              { offset: 0.28, color: 'rgba(167, 139, 250, 0.3)' },
              { offset: 1, color: 'rgba(167, 139, 250, 0)' },
            ],
          },
          {
            cx: 0.12,
            cy: 0.18,
            radius: 0.5,
            stops: [
              { offset: 0, color: '#67e8f9' },
              { offset: 0.26, color: 'rgba(103, 232, 249, 0.22)' },
              { offset: 1, color: 'rgba(103, 232, 249, 0)' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'liquidCandy',
    category: 'minimal',
    nameZh: '液态糖果',
    nameEn: 'Liquid Candy',
    previewCss:
      'radial-gradient(circle at 18% 15%, #fb7185 0%, rgba(251, 113, 133, 0.24) 26%, transparent 56%), radial-gradient(circle at 80% 78%, #f59e0b 0%, rgba(245, 158, 11, 0.28) 32%, transparent 58%), linear-gradient(140deg, #29113f 0%, #3f1647 48%, #1e1b4b 100%)',
    background: {
      type: 'gradient',
      gradient: {
        angle: 140,
        stops: [
          { offset: 0, color: '#29113f' },
          { offset: 0.48, color: '#3f1647' },
          { offset: 1, color: '#1e1b4b' },
        ],
        radials: [
          {
            cx: 0.8,
            cy: 0.78,
            radius: 0.58,
            stops: [
              { offset: 0, color: '#f59e0b' },
              { offset: 0.32, color: 'rgba(245, 158, 11, 0.28)' },
              { offset: 1, color: 'rgba(245, 158, 11, 0)' },
            ],
          },
          {
            cx: 0.18,
            cy: 0.15,
            radius: 0.56,
            stops: [
              { offset: 0, color: '#fb7185' },
              { offset: 0.26, color: 'rgba(251, 113, 133, 0.24)' },
              { offset: 1, color: 'rgba(251, 113, 133, 0)' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'liquidNeon',
    category: 'minimal',
    nameZh: '液态霓虹',
    nameEn: 'Liquid Neon',
    previewCss:
      'radial-gradient(circle at 18% 12%, #22d3ee 0%, rgba(34, 211, 238, 0.25) 25%, transparent 50%), radial-gradient(circle at 85% 82%, #2dd4bf 0%, rgba(45, 212, 191, 0.26) 30%, transparent 56%), linear-gradient(135deg, #030712 0%, #0f172a 45%, #1f2937 100%)',
    background: {
      type: 'gradient',
      gradient: {
        angle: 135,
        stops: [
          { offset: 0, color: '#030712' },
          { offset: 0.45, color: '#0f172a' },
          { offset: 1, color: '#1f2937' },
        ],
        radials: [
          {
            cx: 0.85,
            cy: 0.82,
            radius: 0.56,
            stops: [
              { offset: 0, color: '#2dd4bf' },
              { offset: 0.3, color: 'rgba(45, 212, 191, 0.26)' },
              { offset: 1, color: 'rgba(45, 212, 191, 0)' },
            ],
          },
          {
            cx: 0.18,
            cy: 0.12,
            radius: 0.5,
            stops: [
              { offset: 0, color: '#22d3ee' },
              { offset: 0.25, color: 'rgba(34, 211, 238, 0.25)' },
              { offset: 1, color: 'rgba(34, 211, 238, 0)' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'appleBloom',
    category: 'minimal',
    nameZh: '澄蓝绽放',
    nameEn: 'Apple Bloom',
    previewCss:
      'radial-gradient(circle at 22% 16%, rgba(255,255,255,0.48) 0%, transparent 42%), radial-gradient(circle at 78% 78%, rgba(255,255,255,0.2) 0%, transparent 46%), linear-gradient(135deg, #1d4ed8 0%, #2563eb 30%, #0ea5e9 66%, #14b8a6 100%)',
    background: {
      type: 'gradient',
      gradient: {
        angle: 135,
        stops: [
          { offset: 0, color: '#1d4ed8' },
          { offset: 0.3, color: '#2563eb' },
          { offset: 0.66, color: '#0ea5e9' },
          { offset: 1, color: '#14b8a6' },
        ],
        radials: [
          {
            cx: 0.78,
            cy: 0.78,
            radius: 0.46,
            stops: [
              { offset: 0, color: 'rgba(255,255,255,0.2)' },
              { offset: 1, color: 'rgba(255,255,255,0)' },
            ],
          },
          {
            cx: 0.22,
            cy: 0.16,
            radius: 0.42,
            stops: [
              { offset: 0, color: 'rgba(255,255,255,0.48)' },
              { offset: 1, color: 'rgba(255,255,255,0)' },
            ],
          },
        ],
      },
    },
  },
  {
    id: 'transparent',
    category: 'minimal',
    nameZh: '透明背景',
    nameEn: 'Transparent',
    background: {
      type: 'transparent',
    },
    style: { frameRadius: 0, borderWidth: 0 },
  },

  // ---------- MACOS DESKTOP WALLPAPERS (5 original same-origin WebP assets) ----------
  {
    id: 'sequoiaTwilight',
    category: 'macos',
    nameZh: 'Sequoia 暮光',
    nameEn: 'Sequoia Twilight',
    thumbAssetPath: 'backgrounds/macos/sequoia-twilight-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/macos/sequoia-twilight.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.03,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'sonomaSilk',
    category: 'macos',
    nameZh: 'Sonoma 流体丝绸',
    nameEn: 'Sonoma Silk',
    thumbAssetPath: 'backgrounds/macos/sonoma-silk-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/macos/sonoma-silk.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.03,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'venturaArc',
    category: 'macos',
    nameZh: 'Ventura 暖光弧面',
    nameEn: 'Ventura Warm Arc',
    thumbAssetPath: 'backgrounds/macos/ventura-arc-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/macos/ventura-arc.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.03,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.55,
    },
  },
  {
    id: 'montereyRibbon',
    category: 'macos',
    nameZh: 'Monterey 暗夜丝带',
    nameEn: 'Monterey Ribbon',
    thumbAssetPath: 'backgrounds/macos/monterey-ribbon-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/macos/monterey-ribbon.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'titaniumFlow',
    category: 'macos',
    nameZh: 'Titanium 钛金属流光',
    nameEn: 'Titanium Flow',
    thumbAssetPath: 'backgrounds/macos/titanium-flow-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/macos/titanium-flow.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.02,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },

  // ---------- SCENIC DESKTOP (6 same-origin WebP assets) ----------
  {
    id: 'alpineDawn',
    category: 'scenic',
    nameZh: '晨曦雪山',
    nameEn: 'Alpine Dawn',
    thumbAssetPath: 'backgrounds/scenic/alpine-dawn-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/scenic/alpine-dawn.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'coastalHaze',
    category: 'scenic',
    nameZh: '海岸薄雾',
    nameEn: 'Coastal Haze',
    thumbAssetPath: 'backgrounds/scenic/coastal-haze-thumb.webp',
    isLightSurface: true,
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/scenic/coastal-haze.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
    style: { borderWidth: 1, borderColor: 'rgba(15,23,42,0.12)' },
  },
  {
    id: 'nordicFjord',
    category: 'scenic',
    nameZh: '北欧峡湾',
    nameEn: 'Nordic Fjord',
    thumbAssetPath: 'backgrounds/scenic/nordic-fjord-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/scenic/nordic-fjord.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.05,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'desertDusk',
    category: 'scenic',
    nameZh: '暮色沙丘',
    nameEn: 'Desert Dusk',
    thumbAssetPath: 'backgrounds/scenic/desert-dusk-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/scenic/desert-dusk.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'forestMist',
    category: 'scenic',
    nameZh: '林间晨岚',
    nameEn: 'Forest Mist',
    thumbAssetPath: 'backgrounds/scenic/forest-mist-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/scenic/forest-mist.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'cobaltSky',
    category: 'scenic',
    nameZh: '晴空云层',
    nameEn: 'Cobalt Sky',
    thumbAssetPath: 'backgrounds/scenic/cobalt-sky-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/scenic/cobalt-sky.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.02,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.45,
    },
  },

  // ---------- EDITORIAL TEXTURE (5 same-origin WebP assets) ----------
  {
    id: 'warmPaper',
    category: 'editorial',
    nameZh: '温润棉纸',
    nameEn: 'Warm Paper',
    thumbAssetPath: 'backgrounds/editorial/warm-paper-thumb.webp',
    isLightSurface: true,
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/editorial/warm-paper.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
    style: { borderWidth: 1, borderColor: 'rgba(15,23,42,0.12)', shadow: 34 },
  },
  {
    id: 'charcoalGrain',
    category: 'editorial',
    nameZh: '炭黑胶片',
    nameEn: 'Charcoal Film',
    thumbAssetPath: 'backgrounds/editorial/charcoal-grain-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/editorial/charcoal-grain.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
    style: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', shadow: 48 },
  },
  {
    id: 'risographSand',
    category: 'editorial',
    nameZh: '孔版印刷',
    nameEn: 'Risograph Sand',
    thumbAssetPath: 'backgrounds/editorial/risograph-sand-thumb.webp',
    isLightSurface: true,
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/editorial/risograph-sand.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
    style: { borderWidth: 1, borderColor: 'rgba(15,23,42,0.12)', shadow: 34 },
  },
  {
    id: 'linenWeave',
    category: 'editorial',
    nameZh: '亚麻织纹',
    nameEn: 'Brushed Linen',
    thumbAssetPath: 'backgrounds/editorial/linen-weave-thumb.webp',
    isLightSurface: true,
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/editorial/linen-weave.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
    style: { borderWidth: 1, borderColor: 'rgba(15,23,42,0.12)', shadow: 36 },
  },
  {
    id: 'slateMesh',
    category: 'editorial',
    nameZh: '哑光岩板',
    nameEn: 'Matte Slate',
    thumbAssetPath: 'backgrounds/editorial/slate-mesh-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/editorial/slate-mesh.webp',
      imagePixelated: false,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },

  // ---------- PIXEL LANDSCAPE (5 crisp dithered pixel art WebP assets) ----------
  {
    id: 'pixelMeadow',
    category: 'pixel',
    nameZh: '像素晴野',
    nameEn: 'Pixel Meadow',
    thumbAssetPath: 'backgrounds/pixel/pixel-meadow-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/pixel/pixel-meadow.webp',
      imagePixelated: true,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.03,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'pixelSunsetCity',
    category: 'pixel',
    nameZh: '落日像素城',
    nameEn: 'Sunset City',
    thumbAssetPath: 'backgrounds/pixel/pixel-sunset-city-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/pixel/pixel-sunset-city.webp',
      imagePixelated: true,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'pixelPineLake',
    category: 'pixel',
    nameZh: '像素松湖',
    nameEn: 'Pine Lake',
    thumbAssetPath: 'backgrounds/pixel/pixel-pine-lake-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/pixel/pixel-pine-lake.webp',
      imagePixelated: true,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'pixelStarlight',
    category: 'pixel',
    nameZh: '极光星夜',
    nameEn: 'Pixel Starlight',
    thumbAssetPath: 'backgrounds/pixel/pixel-starlight-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/pixel/pixel-starlight.webp',
      imagePixelated: true,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.02,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.45,
    },
  },
  {
    id: 'pixelDesertMoon',
    category: 'pixel',
    nameZh: '大漠明月',
    nameEn: 'Desert Moon',
    thumbAssetPath: 'backgrounds/pixel/pixel-desert-moon-thumb.webp',
    background: {
      type: 'image',
      imageAssetPath: 'backgrounds/pixel/pixel-desert-moon.webp',
      imagePixelated: true,
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0.04,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },

  // ---------- ASCII VECTOR BACKGROUNDS (5 native Canvas monospace presets) ----------
  {
    id: 'asciiTopographic',
    category: 'ascii',
    nameZh: '等高线 ASCII',
    nameEn: 'Topographic ASCII',
    background: {
      type: 'ascii',
      ascii: {
        pattern: 'topographic',
        bgColor: '#0d1117',
        bgColorEnd: '#151c27',
        glyphColors: ['#293548', '#527091', '#93c5fd'],
        charset: ' .:-=+*#%@',
        cellSize: 18,
      },
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'asciiTerminal',
    category: 'ascii',
    nameZh: '暗夜终端光场',
    nameEn: 'Terminal Matrix',
    background: {
      type: 'ascii',
      ascii: {
        pattern: 'terminal',
        bgColor: '#060c09',
        bgColorEnd: '#0b1712',
        glyphColors: ['#143627', '#267855', '#5eead4'],
        charset: ' .:;+=01x#',
        cellSize: 17,
      },
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'asciiPaper',
    category: 'ascii',
    nameZh: '浅色纸感波浪',
    nameEn: 'Paper ASCII',
    isLightSurface: true,
    background: {
      type: 'ascii',
      ascii: {
        pattern: 'paper',
        bgColor: '#f3eee5',
        bgColorEnd: '#e6dfd2',
        glyphColors: ['#b6ada0', '#736b61', '#272420'],
        charset: ' ·,-~=+*/\\',
        cellSize: 18,
      },
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
    style: { borderWidth: 1, borderColor: 'rgba(15,23,42,0.14)', shadow: 34 },
  },
  {
    id: 'asciiAcid',
    category: 'ascii',
    nameZh: '酸橙电光字符',
    nameEn: 'Acid Terminal',
    background: {
      type: 'ascii',
      ascii: {
        pattern: 'acid',
        bgColor: '#0a0b0d',
        bgColorEnd: '#121512',
        glyphColors: ['#2a3f15', '#76b922', '#d9f99d'],
        charset: ' .:;!|/\\#@',
        cellSize: 18,
      },
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'asciiHalftone',
    category: 'ascii',
    nameZh: '点阵密度渐变',
    nameEn: 'Halftone ASCII',
    background: {
      type: 'ascii',
      ascii: {
        pattern: 'halftone',
        bgColor: '#10121b',
        bgColorEnd: '#191d2d',
        glyphColors: ['#313954', '#6d78a6', '#d8dcff'],
        charset: ' ·:o+*#%@',
        cellSize: 17,
      },
      blur: 0,
      brightness: 1,
      overlayColor: '#000000',
      overlayOpacity: 0,
      zoom: 1,
      positionX: 0.5,
      positionY: 0.5,
    },
  },

  // ---------- AUTO BLUR (Screenshot-derived blur scenes) ----------
  {
    id: 'autoBlurDark',
    category: 'blur',
    nameZh: '深色延伸模糊',
    nameEn: 'Soft Blur Dark',
    previewCss: 'linear-gradient(135deg, #1f2937 0%, #0f172a 100%)',
    background: {
      type: 'screenshotBlur',
      blur: 42,
      brightness: 0.85,
      overlayColor: '#000000',
      overlayOpacity: 0.28,
      zoom: 1.35,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'autoBlurFrost',
    category: 'blur',
    nameZh: '柔和雾面模糊',
    nameEn: 'Soft Blur Frost',
    previewCss: 'linear-gradient(135deg, #64748b 0%, #334155 100%)',
    background: {
      type: 'screenshotBlur',
      blur: 56,
      brightness: 1.05,
      overlayColor: '#ffffff',
      overlayOpacity: 0.16,
      zoom: 1.45,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
  {
    id: 'autoBlurDeep',
    category: 'blur',
    nameZh: '浓郁暗调模糊',
    nameEn: 'Deep Ambient',
    previewCss: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
    background: {
      type: 'screenshotBlur',
      blur: 68,
      brightness: 0.72,
      overlayColor: '#09090b',
      overlayOpacity: 0.42,
      zoom: 1.6,
      positionX: 0.5,
      positionY: 0.5,
    },
  },
];

export const CUSTOM_SOLID_SWATCHES = [
  '#18181b',
  '#27272a',
  '#3f3f46',
  '#0f172a',
  '#1e293b',
  '#e4e4e7',
  '#f4f4f5',
  '#ede9df',
  '#1e3a5f',
  '#1f3a34',
  '#4a2533',
  '#3b2f2f',
];

export const CUSTOM_GRADIENT_SWATCHES: Array<{
  id: string;
  start: string;
  end: string;
  angle: number;
}> = [
  { id: 'slate', start: '#334155', end: '#0f172a', angle: 135 },
  { id: 'zinc', start: '#52525b', end: '#18181b', angle: 135 },
  { id: 'ocean', start: '#1d4ed8', end: '#0f766e', angle: 135 },
  { id: 'dusk', start: '#7c3aed', end: '#db2777', angle: 135 },
  { id: 'amber', start: '#b45309', end: '#451a03', angle: 145 },
  { id: 'paper', start: '#f5f2eb', end: '#d6cfc2', angle: 160 },
];

export function getPresetById(id: string): ScenePreset {
  return (
    SCENE_PRESETS.find((p) => p.id === id) ||
    SCENE_PRESETS.find((p) => p.id === DEFAULT_PRESET_ID) ||
    SCENE_PRESETS[0]
  );
}

export function buildStateFromPreset(
  preset: ScenePreset,
  preserveCanvas: SceneState['canvas'],
  preserveCustomBg?: { url: string | null; name: string | null }
): SceneState {
  const nextBg: BackgroundState = {
    ...BASE_BACKGROUND,
    ...preset.background,
    gradient: preset.background.gradient
      ? {
          angle: preset.background.gradient.angle,
          stops: preset.background.gradient.stops.map((s) => ({ ...s })),
          radials: preset.background.gradient.radials?.map((r) => ({
            ...r,
            stops: r.stops.map((s) => ({ ...s })),
          })),
        }
      : {
          angle: BASE_BACKGROUND.gradient.angle,
          stops: BASE_BACKGROUND.gradient.stops.map((s) => ({ ...s })),
        },
    ascii: preset.background.ascii
      ? {
          ...preset.background.ascii,
          glyphColors: [...preset.background.ascii.glyphColors] as [string, string, string],
        }
      : {
          ...BASE_BACKGROUND.ascii,
          glyphColors: [...BASE_BACKGROUND.ascii.glyphColors] as [string, string, string],
        },
    customImageUrl: preserveCustomBg?.url ?? null,
    customImageName: preserveCustomBg?.name ?? null,
  };

  return {
    canvas: { ...preserveCanvas },
    background: nextBg,
    layout: {
      ...BASE_LAYOUT,
      ...(preset.layout ?? {}),
    },
    style: {
      ...BASE_STYLE,
      ...(preset.style ?? {}),
    },
    template: {
      id: preset.id,
      modified: false,
    },
  };
}

export function createInitialSceneState(): SceneState {
  return buildStateFromPreset(getPresetById(DEFAULT_PRESET_ID), {
    ratio: 'auto',
    exportScale: 2,
  });
}
