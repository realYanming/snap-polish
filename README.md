# SnapPolish

**Clipboard-first screenshot beautifier studio for polished sharing.**

[中文版本](README_ZH.md) | [**Live Demo**](https://realyanming.github.io/snap-polish/)

![SnapPolish Screenshot](assets/screenshot_en.png)

## Overview

SnapPolish V2 is a lightweight, canvas-first screenshot studio running 100% locally in your browser. Paste a screenshot, pick a visual scene, optionally choose a social or presentation aspect ratio, and copy or download a crisp high-resolution PNG in seconds. Your images never leave your device.

## What's New in V2

- **Independent Canvas & Export Engine**: Live preview and high-res PNG export share one unified Canvas renderer (`src/engine/`). Output dimensions never shrink on narrow viewports, with built-in `1x / 2x` scaling and safe browser canvas pixel guardrails.
- **Aspect Ratios Built for Publishing**: Defaults to `Auto` (adapts to your screenshot), with one-click switching to `1:1`, `4:5`, `16:9`, and `9:16`. Screenshots stay completely visible (`Contain / Fit`) without accidental cropping.
- **Upgraded Background System**:
  - **Minimal Studio**: All 9 classic studio solids, gradients, liquid aurora blends, and clean alpha transparency (no unwanted outer border).
  - **macOS Wallpapers**: 5 original procedural MacBook-inspired wallpapers (Sequoia Twilight, Sonoma Silk, Ventura Warm Arc, Monterey Ribbon, Titanium Flow) stored as same-origin WebP assets.
  - **Scenic Desktop**: 6 same-origin compressed atmospheric landscape wallpapers.
  - **Editorial Texture**: 5 tactile paper, darkroom film grain, risograph, linen, and matte slate textures.
  - **Pixel Landscape**: 5 crisp Bayer-dithered pixel-art landscapes rendered with nearest-neighbor background sharpness while keeping foreground screenshots razor sharp.
  - **ASCII Vector Fields**: 5 native Canvas vector-crisp monospace ASCII presets (Topographic, Terminal Matrix, Paper ASCII, Acid Terminal, Halftone ASCII) rendered at exact output resolution across 1x/2x and all 5 aspect ratios.
  - **Auto Blur**: Edge-bleed-free overscanned Gaussian blur derived from your active screenshot.
  - **Custom Local Image & Color/Gradient**: Upload any local background image (zero server upload, cover framing, automatic Object URL cleanup) or customize solid colors and linear gradients.
  - **Progressive Background Adjust**: Collapsible Blur, Brightness, Overlay tint, Zoom, and 3x3 Focal Point controls.
- **High-Contrast Minimal Studio Interface**: DesignMe-inspired monochrome Ink system defaulting to Light Studio with one-click Light / Dark mode toggle, fully rounded pill controls, Top Bar export & ratio controls (`Copy` primary Ink pill + `PNG · 2x` save menu), 3-tab Inspector (`Scenes / Layout / Style`), floating creator Follow badge (DOM-only, excluded from exports), drag-and-drop & Replace image workflow, keyboard accessibility, and Chinese / English bilingual toggle.

## Tech Stack

- **Vite + TypeScript + React + Tailwind CSS**
- **Pure Native 2D Canvas Engine** (`src/engine/`, zero server dependency)
- **Same-origin WebP background assets** (`public/backgrounds/`, full-res + thumbnails)

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

Regenerate or replace built-in backgrounds:

- Built-in assets live under `public/backgrounds/{scenic,editorial,pixel}/` as `<id>.webp` and `<id>-thumb.webp`.
- You can replace any file directly or regenerate the default procedural pack via `npm run generate:backgrounds`.

## Deployment

Includes a ready-to-use GitHub Actions workflow (`.github/workflows/deploy.yml`) that builds with `VITE_BASE_PATH=/snap-polish/` and deploys static artifacts directly to GitHub Pages.

> **Note**: For full clipboard image copy support (especially in Safari), serve over `https://` or `http://localhost`.

## License

MIT © [SnapPolish](https://github.com/realYanming/snap-polish)

Created by [@realYanming](https://x.com/realYanming)
