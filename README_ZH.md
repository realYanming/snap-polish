# SnapPolish

**剪贴板优先的截图美化工作台，10 秒产出可发布的高清视觉素材。**

[English Version](README.md) | [**在线体验**](https://realyanming.github.io/snap-polish/)

![SnapPolish Screenshot](assets/screenshot_zh.png)

## 简介

SnapPolish V2 是一款 100% 运行在浏览器本地的轻量截图美化工作台。按下 `Cmd/Ctrl + V` 粘贴截图（或拖放、上传图片），挑选场景预设与输出比例，即可一键复制或导出高清 PNG。所有图片均在本地处理，绝不上传至任何服务器。

## V2 核心升级

- **独立画布与统一导出引擎**：实时预览与高清导出共用同一套原生 Canvas 渲染模块（`src/engine/`），彻底脱离页面视口尺寸限制，宽窄屏导出画质与像素尺寸完全一致；支持 `1x / 2x` 倍率导出与浏览器安全像素上限保护。
- **发布级画布比例**：默认保持 `Auto` 自适应截图比例，同时支持一键切换 `1:1`、`4:5`、`16:9`、`9:16`；固定比例下默认完整等比展示截图不自动裁切，并在比例明显不匹配时给出轻提示。
- **全新背景系统**：
  - **Minimal Studio（极简棚拍）**：完整保留并整理原版 9 个纯色、流体渐变与透明预设，并修复透明背景导出多余白边问题。
  - **macOS 桌面壁纸**：内置 5 套原创程序化生成的 MacBook 质感壁纸（Sequoia 暮光、Sonoma 流体丝绸、Ventura 暖光弧面、Monterey 暗夜丝带、Titanium 钛金属流光），同源 WebP 大图加缩略图，零版权与跨域风险。
  - **Scenic Desktop（风景壁纸）**：内置 6 套同源本地压缩风景背景，零外部图床跨域风险。
  - **Editorial Texture（质感纹理）**：内置 5 套棉纸、暗房胶片颗粒、孔版印刷、亚麻织纹与哑光岩板纹理。
  - **Pixel Landscape（像素风景）**：内置 5 套有序网点像素风景，保持背景像素锐利且前景截图清晰无损。
  - **ASCII 矢量字符背景**：内置 5 套原生 Canvas 矢量级等宽字符场预设（等高线 ASCII、暗夜终端光场、浅色纸感波浪、酸橙电光字符、点阵密度渐变），按目标输出分辨率实时绘制，1x/2x 与 5 种比例下均保持绝对锐利，并支持模糊/明度/遮罩微调。
  - **Auto Blur（延伸模糊）**：基于当前截图做离屏外扩模糊与明暗遮罩，高模糊值下四边无白边、无透明缝。
  - **自定义本地图片与颜色/渐变**：支持上传本地任意图片作为背景（纯本地读取、`cover` 居中铺满、替换时自动释放内存），支持自定义纯色与双色渐变角度。
  - **按需展开微调（Adjust）**：支持模糊强度、背景明度、暗色/亮色遮罩、背景缩放及九宫格焦点位置调节。
- **高对比圆润极简工作台 UI**：采用黑白灰 Ink 视觉体系，默认亮色 Studio 模式并支持顶栏一键切换亮暗主题与持久化；全系圆润胶囊控件、唯一墨黑/纯白高对比 `Copy` 主按钮、右侧三标签检查器（场景 / 布局 / 外观）与画布右下角创作者悬浮关注胶囊（纯 DOM 悬浮不混入导出），支持键盘无障碍操作与移动端抽屉面板。

## 技术栈

- **Vite + TypeScript + React + Tailwind CSS**
- **纯原生 2D Canvas 渲染管线**（`src/engine/`，零后端依赖）
- **同源本地 WebP 背景资产**（`public/backgrounds/`，高清大图 + 轻量缩略图）

## 本地开发

```bash
npm install
npm run dev
```

生产构建与本地预览：

```bash
npm run build
npm run preview
```

背景素材替换与生成：

- 内置背景统一存放在 `public/backgrounds/{scenic,editorial,pixel}/`，包含 `<id>.webp` 大图与 `<id>-thumb.webp` 缩略图，可直接替换同名文件。
- 如需重新生成默认程序化素材包，可运行 `npm run generate:backgrounds`。

## 部署

仓库内置 `.github/workflows/deploy.yml`，推送至 `main` 分支后自动以 `VITE_BASE_PATH=/snap-polish/` 构建并部署至 GitHub Pages。

> **提示**：为了获得完整的剪贴板图片复制能力（尤其是 Safari），建议在 `https://` 或 `http://localhost` 环境下访问。

## 开源协议

MIT © [SnapPolish](https://github.com/realYanming/snap-polish)

Created by [@realYanming](https://x.com/realYanming)
