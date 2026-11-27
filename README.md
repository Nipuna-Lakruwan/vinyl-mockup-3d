# Vinyl Mockup 3D Studio

[![Live Demo](https://img.shields.io/badge/Live_Demo-Launch_App-10b981?style=for-the-badge&logo=githubpages&logoColor=white)](https://nipuna-lakruwan.github.io/vinyl-mockup-3d/)

**Live Demo:** https://nipuna-lakruwan.github.io/vinyl-mockup-3d/

A real-time WebGL PBR physical media mockup studio built with React 18, TypeScript, Vanilla Three.js, Vite 6, and Tailwind CSS v4. Design, spin, light, and export 4K transparent PNGs or 360-degree turntable looping WebM videos of Vinyl LPs, Transparent Cassettes, Graded Holographic Foil Cards, and Luxury 3D Packaging Boxes directly in your browser.

![Vinyl Mockup 3D Studio Hero Showcase](./docs/screenshots/hero.png)

## Highlights

- **4 Procedural Physical 3D Mockup Models** rendered with physically based `MeshPhysicalMaterial`, custom procedural studio lightbox PMREM reflections, and real-time damped orbit/zoom controls:
  1. **Vinyl LP + Sleeve**: Matte gatefold cardboard outer sleeve with cover art, printed spine, editorial back tracklist, and an authentic 12-inch grooved 180g vinyl disc that slides out smoothly and spins on a turntable.
  2. **Transparent Cassette**: Clear polycarbonate retro cassette shell with visible spinning spoked tape reels, metallic corner screws, printed paper J-card sticker label, color-tinted shell optics, and an outer clear acrylic slipcase.
  3. **Holographic Foil Card**: Graded collectible trading card inside a bevelled acrylic slab (`GEM MT 10` header plaque) with real-time iridescent rainbow foil sheen and micro-prism specular shift as you orbit.
  4. **3D Product Box**: Minimalist luxury packaging box with front artwork, printed spine, metallic foil trim bands, and a telescopic outer lid that glides open to reveal a satin inner tray.
- **Tactile Swiss Studio Controls**:
  - Drag-and-drop custom cover artwork (`PNG, JPG, WebP`) with automatic square center-cropping.
  - **8 Built-in CORS-Free Procedural Cover Artworks**: Synthwave LP, Jazz Blue Note, Brutalist Mono, Cosmic Hologram, Indie Botanical, Acid Techno, Lo-Fi Night, and Ambient Silk.
  - **7 Collector Disc & Shell Finishes**: Obsidian Black, Translucent Ruby, Clear Splatter, Electric Cobalt, Gold Foil, Mint Pastel, and Marble.
  - **Dynamic Label & Spine Typography**: Custom Artist Name, Album/Card Title, Edition/Catalog Number, and Spine Label rendered live onto the vinyl center label, cassette J-card, holographic slab plaque, and box spine.
  - **Precision Scrubbable Sliders**: Disc Slide Out, Spin Speed, Holographic Sheen, Clearcoat Gloss, Light Angle, Exposure, Camera Tilt, and Auto-Turntable toggle.
- **Studio Backdrops & Camera Presets**:
  - 6 Lighting & Backdrop Presets: Soft Lavender, Gallery White, Dark Obsidian, Sunset Studio, Neon Rim, and Transparent PNG.
  - 5 Camera Angle Presets: Hero 3/4, Front Flat, Side Isometric, Dramatic Low, and Spinning Showcase.
- **Production Export Suite**:
  - **4K PNG Export (`3840x2160`)** with optional true alpha transparency.
  - **360-Degree Turntable Looping WebM Video** recorded straight from WebGL (`canvas.captureStream` + `MediaRecorder`).
  - **Snapshot History Drawer** persisted in `localStorage` with live rendered thumbnails.
  - **Shareable `#preset=...` URL Links** encoding full model, finish, typography, lighting, and camera parameters.

![4 Interactive 3D Physical Mockup Models](./docs/screenshots/models.png)

## Tech Stack

- **Framework**: React 18 + TypeScript (Strict Mode)
- **3D WebGL Engine**: Vanilla Three.js (`three` + `@types/three`) with procedural `PMREMGenerator` lightbox environment
- **Build Tool**: Vite 6 (`base: './'` for zero-config GitHub Pages deployment)
- **Styling**: Tailwind CSS v4 + Inter, Instrument Serif, and JetBrains Mono typography
- **Testing**: Vitest (Node test environment covering geometry, spherical optics, lighting rig, clamping, and preset URL codec)

## Getting Started

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run unit tests
npm test

# Type-check and build production bundle
npm run build
```

## Project Structure

```text
vinyl-mockup-3d/
├── .github/workflows/deploy.yml   # CI/CD: test, build, and deploy to GitHub Pages
├── src/
│   ├── components/
│   │   ├── ControlInspector.tsx   # Floating Swiss studio control sidebar
│   │   ├── HistoryDrawer.tsx      # Slide-over Snapshot History drawer
│   │   ├── StudioViewport.tsx     # Interactive WebGL stage & HUD controls
│   │   └── TactileSlider.tsx      # Precision scrubbable fill-bar slider
│   ├── engine/
│   │   ├── engine.test.ts         # Vitest unit test suite
│   │   ├── presets.ts             # Model, vinyl finish, backdrop, camera & cover catalogs
│   │   ├── proceduralArtwork.ts   # 8 procedural covers & dynamic label/groove maps
│   │   ├── sceneMath.ts           # Clamping, spherical camera, LP layout & URL codec
│   │   └── threeStudio.ts         # Vanilla Three.js PBR studio & export engine
│   ├── types/studio.ts            # Strict TypeScript domain models
│   ├── App.tsx                    # Studio state, export actions & hash hydration
│   ├── index.css                  # Tailwind v4 theme & editorial backdrops
│   └── main.tsx                   # React 18 entry point
├── index.html
├── LICENSE
├── package.json
└── vite.config.ts
```

## License

MIT License (c) 2026 Nipuna Lakruwan. See [LICENSE](./LICENSE) for details.
