import type { CanvasRatioId, Language } from '../engine/types';

export const LANG_STORAGE_KEY = 'screenshot_beautifier_lang';

export function getSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return 'zh';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors.
  }
}

export interface TranslationPack {
  documentTitle: string;
  brandName: string;
  replaceImage: string;
  uploadImage: string;
  copyIdle: string;
  copyCopying: string;
  copyCopied: string;
  downloadPng: string;
  exportMenuLabel: string;
  exportScale1x: string;
  exportScale2x: string;
  exportStandardHint: string;
  exportRetinaHint: string;
  ratioMenuLabel: string;
  recommended: string;
  ratioLabels: Record<CanvasRatioId, { title: string; subtitle: string }>;
  mismatchHint: string;
  mismatchSwitchAction: string;
  emptyTitle: string;
  emptySubtitle: string;
  emptyPasteShortcut: string;
  emptyUploadBtn: string;
  emptyPrivacyNote: string;
  dropOverlayTitle: string;
  dropOverlaySubtitle: string;
  tabScenes: string;
  tabLayout: string;
  tabStyle: string;
  sourcePresets: string;
  sourceAutoBlur: string;
  sourceUpload: string;
  sourceColor: string;
  catAll: string;
  catMinimal: string;
  catMacos: string;
  catScenic: string;
  catEditorial: string;
  catPixel: string;
  catAscii: string;
  autoBlurNote: string;
  uploadBgTitle: string;
  uploadBgDesc: string;
  uploadBgBtn: string;
  uploadBgReplace: string;
  uploadBgClear: string;
  uploadBgPrivacy: string;
  colorModeSolid: string;
  colorModeGradient: string;
  colorModeTransparent: string;
  colorSolidLabel: string;
  colorStartLabel: string;
  colorEndLabel: string;
  colorAngleLabel: string;
  transparentDesc: string;
  adjustHeading: string;
  blurLabel: string;
  brightnessLabel: string;
  overlayLabel: string;
  overlayTintDark: string;
  overlayTintLight: string;
  zoomLabel: string;
  focalPointLabel: string;
  paddingLabel: string;
  shotScaleLabel: string;
  alignHLabel: string;
  alignVLabel: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  alignTop: string;
  alignMiddle: string;
  alignBottom: string;
  canvasRatioNote: string;
  frameRadiusLabel: string;
  shotRadiusLabel: string;
  shadowLabel: string;
  borderLabel: string;
  modifiedBadge: string;
  resetScene: string;
  clampedNotice: string;
  inspectorToggle: string;
  statusWaiting: string;
  statusImageLoaded: string;
  statusBgUploaded: string;
  statusOnlyImage: string;
  statusImageLoadFailed: string;
  statusBgLoadFailed: string;
  statusResetDone: string;
  statusRendering: string;
  statusCopied: string;
  statusCopyUnsupported: string;
  statusCopyFailed: string;
  statusExporting: string;
  statusDownloadStarted: string;
  statusDownloadFailed: string;
  githubLabel: string;
  authorLabel: string;
  followCta: string;
  followAriaLabel: string;
  themeToDark: string;
  themeToLight: string;
}

export const UI_TEXT: Record<Language, TranslationPack> = {
  zh: {
    documentTitle: 'SnapPolish - 截图美化工作台',
    brandName: 'SnapPolish',
    replaceImage: '替换截图',
    uploadImage: '上传截图',
    copyIdle: '复制图片',
    copyCopying: '复制中...',
    copyCopied: '已复制',
    downloadPng: '下载 PNG',
    exportMenuLabel: '选择导出倍率',
    exportScale1x: 'PNG · 1x',
    exportScale2x: 'PNG · 2x',
    exportStandardHint: '标准分辨率',
    exportRetinaHint: '高清 Retina',
    ratioMenuLabel: '画布比例',
    recommended: '推荐',
    ratioLabels: {
      auto: { title: 'Auto', subtitle: '自适应截图比例' },
      '1:1': { title: '1:1', subtitle: '方形社媒图文' },
      '4:5': { title: '4:5', subtitle: '小红书 / 竖版图文' },
      '16:9': { title: '16:9', subtitle: '横版演示 / 博客封面' },
      '9:16': { title: '9:16', subtitle: '竖屏封面 / Story' },
    },
    mismatchHint: '当前比例下截图会显得较小，建议切换为',
    mismatchSwitchAction: '一键切换',
    emptyTitle: '粘贴或拖放截图开始美化',
    emptySubtitle: '直接按下快捷键从剪贴板导入，或点击下方按钮选择本地图片。',
    emptyPasteShortcut: 'Cmd / Ctrl + V',
    emptyUploadBtn: '选择本地图片',
    emptyPrivacyNote: '100% 浏览器本地处理，图片不会上传至任何服务器',
    dropOverlayTitle: '松开即可导入截图',
    dropOverlaySubtitle: '支持 PNG、JPG、WebP 等常见图片格式',
    tabScenes: '场景',
    tabLayout: '布局',
    tabStyle: '外观',
    sourcePresets: '预设',
    sourceAutoBlur: '延伸模糊',
    sourceUpload: '图片背景',
    sourceColor: '颜色',
    catAll: '全部',
    catMinimal: '极简',
    catMacos: 'macOS',
    catScenic: '风景',
    catEditorial: '纹理',
    catPixel: '像素',
    catAscii: 'ASCII',
    autoBlurNote: '自动取当前截图边缘外扩模糊作为背景，无白边漏缝。',
    uploadBgTitle: '自定义本地背景图',
    uploadBgDesc: '选择任意本地图片作为背景，默认 Cover 居中铺满且不留白边。',
    uploadBgBtn: '上传背景图片',
    uploadBgReplace: '更换图片',
    uploadBgClear: '恢复预设',
    uploadBgPrivacy: '纯本地读取，零网络上传',
    colorModeSolid: '纯色',
    colorModeGradient: '渐变',
    colorModeTransparent: '透明',
    colorSolidLabel: '纯色背景',
    colorStartLabel: '起始色',
    colorEndLabel: '结束色',
    colorAngleLabel: '渐变角度',
    transparentDesc: '导出纯净透明通道 PNG，不附加多余外边框。',
    adjustHeading: '微调当前背景',
    blurLabel: '模糊强度',
    brightnessLabel: '背景明度',
    overlayLabel: '遮罩强度',
    overlayTintDark: '暗色遮罩',
    overlayTintLight: '亮色遮罩',
    zoomLabel: '背景缩放',
    focalPointLabel: '焦点位置',
    paddingLabel: '画布边距',
    shotScaleLabel: '截图缩放',
    alignHLabel: '水平对齐',
    alignVLabel: '垂直对齐',
    alignLeft: '左',
    alignCenter: '中',
    alignRight: '右',
    alignTop: '顶',
    alignMiddle: '中',
    alignBottom: '底',
    canvasRatioNote: '画布比例属于输出格式，请在顶部动作栏切换，切换场景预设不会重置比例。',
    frameRadiusLabel: '画布圆角',
    shotRadiusLabel: '截图圆角',
    shadowLabel: '投影深度',
    borderLabel: '截图细描边',
    modifiedBadge: '已修改',
    resetScene: '恢复预设默认',
    clampedNotice: '已按安全像素上限自动保护输出尺寸',
    inspectorToggle: '参数面板',
    statusWaiting: '等待粘贴或上传截图...',
    statusImageLoaded: '截图已载入，可直接复制或按需微调。',
    statusBgUploaded: '已应用本地自定义背景图。',
    statusOnlyImage: '仅支持图片文件。',
    statusImageLoadFailed: '截图加载失败，请重试。',
    statusBgLoadFailed: '背景图片加载失败，请重试。',
    statusResetDone: '已恢复当前预设默认值（保留画布比例）。',
    statusRendering: '正在渲染高清图像...',
    statusCopied: '已复制高清 PNG 到系统剪贴板。',
    statusCopyUnsupported: '当前浏览器环境不支持直接复制图片，请点击下载 PNG（Safari 需在 HTTPS 或 localhost 下使用）。',
    statusCopyFailed: '复制失败，请稍后重试。',
    statusExporting: '正在导出 PNG...',
    statusDownloadStarted: 'PNG 下载已开始。',
    statusDownloadFailed: '导出失败，请稍后重试。',
    githubLabel: 'GitHub',
    authorLabel: '@realYanming',
    followCta: '关注',
    followAriaLabel: '在 X 上关注 Yanming (@realYanming)',
    themeToDark: '切换为暗色工作台',
    themeToLight: '切换为亮色工作台',
  },
  en: {
    documentTitle: 'SnapPolish - Screenshot Beautifier Studio',
    brandName: 'SnapPolish',
    replaceImage: 'Replace',
    uploadImage: 'Upload',
    copyIdle: 'Copy',
    copyCopying: 'Copying...',
    copyCopied: 'Copied',
    downloadPng: 'Download PNG',
    exportMenuLabel: 'Choose export scale',
    exportScale1x: 'PNG · 1x',
    exportScale2x: 'PNG · 2x',
    exportStandardHint: 'Standard',
    exportRetinaHint: 'Retina HiDPI',
    ratioMenuLabel: 'Canvas ratio',
    recommended: 'Recommended',
    ratioLabels: {
      auto: { title: 'Auto', subtitle: 'Fits screenshot aspect' },
      '1:1': { title: '1:1', subtitle: 'Square social post' },
      '4:5': { title: '4:5', subtitle: 'Portrait feed card' },
      '16:9': { title: '16:9', subtitle: 'Widescreen / blog cover' },
      '9:16': { title: '9:16', subtitle: 'Vertical / Story' },
    },
    mismatchHint: 'Screenshot may appear small in this ratio. Consider',
    mismatchSwitchAction: 'Switch',
    emptyTitle: 'Paste or drop a screenshot',
    emptySubtitle: 'Press the shortcut to import from clipboard, or upload a local image.',
    emptyPasteShortcut: 'Cmd / Ctrl + V',
    emptyUploadBtn: 'Upload Image',
    emptyPrivacyNote: '100% local in-browser processing. Nothing is uploaded.',
    dropOverlayTitle: 'Drop image to load screenshot',
    dropOverlaySubtitle: 'Supports PNG, JPG, WebP and standard image formats',
    tabScenes: 'Scenes',
    tabLayout: 'Layout',
    tabStyle: 'Style',
    sourcePresets: 'Presets',
    sourceAutoBlur: 'Auto Blur',
    sourceUpload: 'Upload',
    sourceColor: 'Color',
    catAll: 'All',
    catMinimal: 'Minimal',
    catMacos: 'macOS',
    catScenic: 'Scenic',
    catEditorial: 'Editorial',
    catPixel: 'Pixel',
    catAscii: 'ASCII',
    autoBlurNote: 'Extends and blurs the active screenshot cleanly with zero edge bleed.',
    uploadBgTitle: 'Custom Local Background',
    uploadBgDesc: 'Choose any local image. Automatically fills the canvas with cover framing.',
    uploadBgBtn: 'Choose Background Image',
    uploadBgReplace: 'Replace Image',
    uploadBgClear: 'Back to Preset',
    uploadBgPrivacy: 'Processed locally, never uploaded',
    colorModeSolid: 'Solid',
    colorModeGradient: 'Gradient',
    colorModeTransparent: 'Transparent',
    colorSolidLabel: 'Solid Color',
    colorStartLabel: 'Start',
    colorEndLabel: 'End',
    colorAngleLabel: 'Angle',
    transparentDesc: 'Exports a clean alpha-channel PNG with no extra outer border.',
    adjustHeading: 'Adjust Background',
    blurLabel: 'Blur',
    brightnessLabel: 'Brightness',
    overlayLabel: 'Overlay',
    overlayTintDark: 'Dark Tint',
    overlayTintLight: 'Light Tint',
    zoomLabel: 'Zoom',
    focalPointLabel: 'Focal Point',
    paddingLabel: 'Padding',
    shotScaleLabel: 'Screenshot Scale',
    alignHLabel: 'Horizontal',
    alignVLabel: 'Vertical',
    alignLeft: 'Left',
    alignCenter: 'Center',
    alignRight: 'Right',
    alignTop: 'Top',
    alignMiddle: 'Middle',
    alignBottom: 'Bottom',
    canvasRatioNote: 'Canvas ratio controls output format in the Top Bar and stays intact when switching scenes.',
    frameRadiusLabel: 'Frame Radius',
    shotRadiusLabel: 'Screenshot Radius',
    shadowLabel: 'Shadow',
    borderLabel: 'Hairline Border',
    modifiedBadge: 'Modified',
    resetScene: 'Reset Scene',
    clampedNotice: 'Output dimensions clamped to safe browser canvas limit',
    inspectorToggle: 'Inspector',
    statusWaiting: 'Waiting for pasted or uploaded screenshot...',
    statusImageLoaded: 'Screenshot loaded. Ready to copy or fine-tune.',
    statusBgUploaded: 'Local custom background applied.',
    statusOnlyImage: 'Only image files are supported.',
    statusImageLoadFailed: 'Failed to load screenshot. Please try again.',
    statusBgLoadFailed: 'Failed to load background image. Please try again.',
    statusResetDone: 'Scene defaults restored (canvas ratio kept).',
    statusRendering: 'Rendering high-resolution PNG...',
    statusCopied: 'Copied high-resolution PNG to clipboard.',
    statusCopyUnsupported: 'Clipboard image copy is unavailable here. Use Download PNG (Safari requires HTTPS or localhost).',
    statusCopyFailed: 'Copy failed. Please try again.',
    statusExporting: 'Exporting PNG...',
    statusDownloadStarted: 'PNG download started.',
    statusDownloadFailed: 'Download failed. Please try again.',
    githubLabel: 'GitHub',
    authorLabel: '@realYanming',
    followCta: 'Follow',
    followAriaLabel: 'Follow Yanming (@realYanming) on X',
    themeToDark: 'Switch to Dark Studio',
    themeToLight: 'Switch to Light Studio',
  },
};
