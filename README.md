<!--
  File: README.md
  Author: Nipuna Lakruwan
  Date: 2026-11-28 (Modified: 2026-11-29)
  Action: Modified
  Previous: Feature-list README ("real-time WebGL PBR physical media mockup studio").
  Change (2026-11-29 by Nipuna Lakruwan): Rewrote the README in the style of my other portfolio
            projects, with a promo reel preview (docs/promo-preview.gif linking to
            docs/promo-reel.mp4), how it works with links to the code, what the tests and CI cover,
            and an honest limits section.
-->

# Vinyl Mockup 3D

**3D mockups of a vinyl record, cassette, trading card or product box, with your artwork on them.**

Live: **https://nipuna-lakruwan.github.io/vinyl-mockup-3d/**

<p align="center">
  <a href="docs/promo-reel.mp4"><img src="docs/promo-preview.gif" width="270" alt="Promo reel preview: a vinyl record sliding out of its sleeve and spinning"></a><br>
  <sub>8-second preview. <a href="docs/promo-reel.mp4">Watch the full reel (MP4, 23 s)</a></sub>
</p>

Drop in a cover image, choose a format, and turn it around in a lit 3D scene. Every model is built
in code with Three.js, with no downloaded 3D files. Export a 4K PNG, with or without a transparent
background, or a looping turntable video.

![Vinyl LP with sleeve](docs/screenshots/hero.png)

## What it does

- **Four models**, built from Three.js geometry with `MeshPhysicalMaterial`:
  1. **Vinyl LP and sleeve:** a 12-inch disc with a groove texture and label that slides out of the
     sleeve and spins.
  2. **Clear cassette:** a transparent shell with spinning reels, a J-card label and a case.
  3. **Holographic card:** a graded card in an acrylic slab with a rainbow sheen that shifts as you
     orbit.
  4. **Product box:** a box with a lid that lifts to show the inner tray.
- **Artwork:** drop your own cover (cropped to a square) or use one of 8 covers drawn in code.
- **Finishes:** 7 disc and shell colours, including clear splatter and marble.
- **Text:** artist, title, catalogue number and spine text drawn onto the label, J-card, slab or box.
- **Scene:** 6 lighting and backdrop presets (one transparent), 5 camera angles, and sliders for
  slide-out, spin, sheen, gloss, light angle, exposure and tilt.
- **Exports:** PNG up to 3840 x 2160, a 360 degree turntable video (WebM), saved snapshots and
  shareable `#preset=` links.

![The four models](docs/screenshots/models.png)

## How it works

| Part | Code |
|---|---|
| Scene, lights, environment reflections, the four models, animation, PNG and video export | [`threeStudio.ts`](src/engine/threeStudio.ts) |
| Pure maths: clamping, camera positions from spherical coordinates, vinyl dimensions, light rig | [`sceneMath.ts`](src/engine/sceneMath.ts) |
| Cover artwork and textures drawn with Canvas 2D | [`proceduralArtwork.ts`](src/engine/proceduralArtwork.ts) |
| Models, finishes, backdrops and camera presets | [`presets.ts`](src/engine/presets.ts) |

The geometry maths sits in `sceneMath.ts`, away from Three.js, so it can be unit tested without a
WebGL context.

Stack: React 18, TypeScript (strict), Vite 6, Tailwind CSS v4, Three.js.

## Tests and CI

10 Vitest tests in [`engine.test.ts`](src/engine/engine.test.ts) cover value clamping (including
NaN and Infinity), light-angle wrapping, spherical to Cartesian camera positions, camera tilt
limits, 12-inch LP geometry, the light rig, `#preset=` round trips and rejection of tampered
tokens, and that the preset catalogues are complete. The GitHub Actions workflow runs ESLint, the
tests and the type-checked build on every push to `main`, then deploys to GitHub Pages.

```bash
npm install
npm run dev     # local dev server
npm run lint    # ESLint
npm test        # Vitest
npm run build   # type-check and build to dist/
```

## Limits and known issues

- **Needs WebGL.** Without it the 3D view does not render.
- **The rendering tests stop at the maths.** Materials, lighting and export are checked by eye,
  not by automated tests.
- **Video export is WebM** through `MediaRecorder`, which Safari supports only partly.
- **4K export is memory hungry.** On low-end phones it can be slow or fail.
- **Models are stylised.** Proportions are close to the real objects but not to print spec, so
  they are for presentation, not packaging proofs.

## Project layout

```text
src/engine/      Three.js scene, scene maths, procedural artwork, presets
src/components/  3D viewport, control inspector, sliders, history drawer
src/types/       studio state types
docs/            screenshots, promo reel and preview
```

## License

MIT. See [LICENSE](LICENSE).
