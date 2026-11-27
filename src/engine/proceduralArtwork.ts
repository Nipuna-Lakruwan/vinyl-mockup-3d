/*
 * File: src/engine/proceduralArtwork.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Procedural CORS-free HTML5 Canvas texture synthesis engine generating 8 museum-grade
 *              album/card cover artworks, dynamic vinyl center labels, concentric micro-groove
 *              bump and roughness maps, splatter and marble vinyl albedos, sleeve back/spine prints,
 *              cassette J-card labels, and graded holographic card overlays.
 */

import type { ArtworkPresetId, MockupMetadata } from '../types/studio';
import type { VinylColorSpec } from './presets';

const thumbnailCache = new Map<string, string>();

/**
 * Deterministic pseudo-random generator for reproducible procedural artwork grain and stars.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Adds fine editorial print grain to a 2D canvas surface so procedural covers feel tactile.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function drawSubtlePaperGrain(
  ctx: CanvasRenderingContext2D,
  size: number,
  alpha: number,
  seed: number
): void {
  const rand = seededRandom(seed);
  ctx.save();
  for (let i = 0; i < Math.floor(size * 3.5); i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2;
    const shade = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha * rand()})`;
    ctx.fillRect(x, y, w, w);
  }
  ctx.restore();
}

/**
 * Renders one of the 8 built-in CORS-free procedural cover artworks onto a square HTMLCanvasElement.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function renderArtworkPresetToCanvas(
  presetId: ArtworkPresetId,
  size = 1024
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const s = size;

  switch (presetId) {
    case 'synthwave-lp': {
      // Deep dusk violet to hot magenta horizon sky
      const sky = ctx.createLinearGradient(0, 0, 0, s * 0.62);
      sky.addColorStop(0, '#0c0720');
      sky.addColorStop(0.45, '#2b1055');
      sky.addColorStop(0.82, '#8b1d68');
      sky.addColorStop(1, '#ff4d8d');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, s, s);

      // Starfield in upper sky
      const rand = seededRandom(8401);
      for (let i = 0; i < 160; i++) {
        const sx = rand() * s;
        const sy = rand() * s * 0.48;
        const r = 0.8 + rand() * 2.1;
        ctx.fillStyle = `rgba(255,245,255,${0.35 + rand() * 0.65})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sliced retro chrome sun
      const sunR = s * 0.24;
      const sunCx = s * 0.5;
      const sunCy = s * 0.45;
      const sunGrad = ctx.createLinearGradient(0, sunCy - sunR, 0, sunCy + sunR);
      sunGrad.addColorStop(0, '#fff3b0');
      sunGrad.addColorStop(0.45, '#ff8e53');
      sunGrad.addColorStop(0.8, '#ff2e7a');
      sunGrad.addColorStop(1, '#9d174d');

      ctx.save();
      ctx.beginPath();
      ctx.arc(sunCx, sunCy, sunR, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = sunGrad;
      ctx.fillRect(sunCx - sunR, sunCy - sunR, sunR * 2, sunR * 2);
      // Horizontal scanline slices across lower sun
      ctx.fillStyle = '#240b42';
      for (let i = 0; i < 7; i++) {
        const y = sunCy + sunR * 0.08 + i * (sunR * 0.125);
        const h = s * (0.006 + i * 0.0028);
        ctx.fillRect(sunCx - sunR, y, sunR * 2, h);
      }
      ctx.restore();

      // Horizon plane
      const ground = ctx.createLinearGradient(0, s * 0.6, 0, s);
      ground.addColorStop(0, '#1e0b3a');
      ground.addColorStop(1, '#080514');
      ctx.fillStyle = ground;
      ctx.fillRect(0, s * 0.6, s, s * 0.4);

      // Perspective neon cyan grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = s * 0.0028;
      const horizonY = s * 0.6;
      for (let i = -10; i <= 10; i++) {
        ctx.beginPath();
        ctx.moveTo(s * 0.5 + i * s * 0.04, horizonY);
        ctx.lineTo(s * 0.5 + i * s * 0.22, s);
        ctx.stroke();
      }
      for (let i = 0; i < 11; i++) {
        const t = Math.pow(i / 10, 1.85);
        const y = horizonY + t * (s - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }

      // Crisp horizon glow line
      ctx.strokeStyle = '#ff6ec7';
      ctx.lineWidth = s * 0.005;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(s, horizonY);
      ctx.stroke();

      // Minimalist editorial top masthead
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = `700 ${Math.round(s * 0.044)}px Inter, sans-serif`;
      ctx.fillText('KAITO WAVE', s * 0.07, s * 0.11);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.font = `500 ${Math.round(s * 0.022)}px "JetBrains Mono", monospace`;
      ctx.fillText('MIDNIGHT TELEMETRY // SYN-084', s * 0.07, s * 0.155);
      drawSubtlePaperGrain(ctx, s, 0.055, 101);
      break;
    }

    case 'jazz-blue-note': {
      // Classic mid-century Reid Miles Blue Note geometric layout
      ctx.fillStyle = '#0c234b';
      ctx.fillRect(0, 0, s, s);

      // Cobalt editorial color field blocks
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(s * 0.08, s * 0.28, s * 0.84, s * 0.64);

      ctx.fillStyle = '#091836';
      ctx.fillRect(s * 0.08, s * 0.28, s * 0.36, s * 0.64);

      // Sculptural brass/cream trumpet bell rings
      ctx.strokeStyle = '#f4efe6';
      ctx.lineWidth = s * 0.028;
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.6, s * 0.21, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = s * 0.012;
      ctx.beginPath();
      ctx.arc(s * 0.56, s * 0.6, s * 0.13, 0, Math.PI * 2);
      ctx.stroke();

      // Solid geometric anchor circle
      ctx.fillStyle = '#f4efe6';
      ctx.beginPath();
      ctx.arc(s * 0.32, s * 0.72, s * 0.085, 0, Math.PI * 2);
      ctx.fill();

      // Swiss typography header
      ctx.fillStyle = '#f4efe6';
      ctx.font = `700 ${Math.round(s * 0.095)}px Inter, sans-serif`;
      ctx.fillText('BLUE', s * 0.075, s * 0.16);
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('MERIDIAN', s * 0.075, s * 0.245);

      ctx.fillStyle = '#f4efe6';
      ctx.font = `500 ${Math.round(s * 0.024)}px "JetBrains Mono", monospace`;
      ctx.fillText('MILES & QUARTET', s * 0.61, s * 0.11);
      ctx.fillText('BLN-419 / STEREO', s * 0.61, s * 0.15);
      drawSubtlePaperGrain(ctx, s, 0.06, 202);
      break;
    }

    case 'brutalist-mono': {
      // High-contrast Swiss International Typographic Style poster cover
      ctx.fillStyle = '#ebe8e0';
      ctx.fillRect(0, 0, s, s);

      // Hairline structural grid
      ctx.strokeStyle = 'rgba(20, 20, 24, 0.15)';
      ctx.lineWidth = s * 0.002;
      for (let i = 1; i < 6; i++) {
        const p = (s / 6) * i;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, s);
        ctx.moveTo(0, p);
        ctx.lineTo(s, p);
        ctx.stroke();
      }

      // Monumental black geometric monoliths
      ctx.fillStyle = '#141418';
      ctx.fillRect(s * 0.08, s * 0.36, s * 0.42, s * 0.56);
      ctx.beginPath();
      ctx.arc(s * 0.68, s * 0.64, s * 0.24, 0, Math.PI * 2);
      ctx.fill();

      // Vermilion Swiss accent block
      ctx.fillStyle = '#ff4929';
      ctx.fillRect(s * 0.54, s * 0.36, s * 0.38, s * 0.11);

      // Bold Grotesk display headline
      ctx.fillStyle = '#141418';
      ctx.font = `700 ${Math.round(s * 0.115)}px Inter, sans-serif`;
      ctx.fillText('FORM 09', s * 0.075, s * 0.19);
      ctx.font = `500 ${Math.round(s * 0.032)}px "JetBrains Mono", monospace`;
      ctx.fillText('STUDIO KVADRAT / CONCRETE', s * 0.08, s * 0.27);
      ctx.fillText('MON-009', s * 0.76, s * 0.27);

      // Crisp white cutout cross inside black block
      ctx.fillStyle = '#ebe8e0';
      ctx.fillRect(s * 0.26, s * 0.56, s * 0.06, s * 0.18);
      ctx.fillRect(s * 0.2, s * 0.62, s * 0.18, s * 0.06);
      drawSubtlePaperGrain(ctx, s, 0.05, 303);
      break;
    }

    case 'cosmic-hologram': {
      // Deep obsidian space with iridescent spectral prism rings
      const bg = ctx.createRadialGradient(s * 0.5, s * 0.48, s * 0.04, s * 0.5, s * 0.5, s * 0.72);
      bg.addColorStop(0, '#2a1859');
      bg.addColorStop(0.45, '#120d26');
      bg.addColorStop(1, '#06060d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s, s);

      // Spectral refraction ribbons
      const colors = ['#22d3ee', '#a855f7', '#f472b6', '#34d399', '#facc15'];
      for (let i = 0; i < colors.length; i++) {
        ctx.save();
        ctx.translate(s * 0.5, s * 0.52);
        ctx.rotate((i * Math.PI) / 5);
        ctx.strokeStyle = colors[i];
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = s * 0.014;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.34, s * 0.14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Central crystal diamond
      ctx.save();
      ctx.translate(s * 0.5, s * 0.52);
      const crystalGrad = ctx.createLinearGradient(-s * 0.16, -s * 0.22, s * 0.16, s * 0.22);
      crystalGrad.addColorStop(0, '#67e8f9');
      crystalGrad.addColorStop(0.5, '#e879f9');
      crystalGrad.addColorStop(1, '#fde047');
      ctx.fillStyle = crystalGrad;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.24);
      ctx.lineTo(s * 0.16, 0);
      ctx.lineTo(0, s * 0.24);
      ctx.lineTo(-s * 0.16, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = s * 0.004;
      ctx.stroke();
      ctx.restore();

      // Starfield dust
      const rand = seededRandom(7771);
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.75})`;
        ctx.beginPath();
        ctx.arc(rand() * s, rand() * s, 0.7 + rand() * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${Math.round(s * 0.042)}px Inter, sans-serif`;
      ctx.fillText('PRISM HORIZON', s * 0.08, s * 0.115);
      ctx.fillStyle = '#a5f3fc';
      ctx.font = `500 ${Math.round(s * 0.022)}px "JetBrains Mono", monospace`;
      ctx.fillText('AETHER FOIL // EDITION HOL-777', s * 0.08, s * 0.155);
      break;
    }

    case 'indie-botanical': {
      // Warm archival linen cream base
      ctx.fillStyle = '#f3ede1';
      ctx.fillRect(0, 0, s, s);

      // Editorial inner frame
      ctx.strokeStyle = '#365848';
      ctx.lineWidth = s * 0.004;
      ctx.strokeRect(s * 0.065, s * 0.065, s * 0.87, s * 0.87);

      // Terracotta sun disc
      ctx.fillStyle = '#d47451';
      ctx.beginPath();
      ctx.arc(s * 0.64, s * 0.42, s * 0.18, 0, Math.PI * 2);
      ctx.fill();

      // Layered botanical fronds
      const drawFrond = (
        baseX: number,
        baseY: number,
        angle: number,
        length: number,
        color: string
      ) => {
        ctx.save();
        ctx.translate(baseX, baseY);
        ctx.rotate(angle);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = s * 0.006;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(length * 0.12, -length * 0.5, 0, -length);
        ctx.stroke();

        for (let i = 1; i <= 8; i++) {
          const t = i / 9;
          const y = -length * t;
          const leafLen = length * (0.24 - t * 0.14);
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(
              side * leafLen * 0.55,
              y,
              leafLen * 0.58,
              leafLen * 0.19,
              side * -0.45,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
        ctx.restore();
      };

      drawFrond(s * 0.38, s * 0.88, -0.18, s * 0.56, '#2d5342');
      drawFrond(s * 0.52, s * 0.9, 0.24, s * 0.48, '#55826d');
      drawFrond(s * 0.26, s * 0.86, -0.42, s * 0.38, '#7ca38e');

      // Serif editorial cover title
      ctx.fillStyle = '#1f2e26';
      ctx.font = `italic 400 ${Math.round(s * 0.092)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Solstice Fern', s * 0.11, s * 0.21);
      ctx.font = `500 ${Math.round(s * 0.023)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#4e6257';
      ctx.fillText('CLARA VALE / BOT-204', s * 0.115, s * 0.26);
      drawSubtlePaperGrain(ctx, s, 0.065, 404);
      break;
    }

    case 'acid-techno': {
      // Deep industrial charcoal with acid chartreuse resonant rings
      ctx.fillStyle = '#0c0f0b';
      ctx.fillRect(0, 0, s, s);

      // Warped concentric frequency contours
      ctx.save();
      ctx.translate(s * 0.5, s * 0.54);
      for (let ring = 1; ring <= 14; ring++) {
        const baseR = ring * s * 0.029;
        ctx.strokeStyle = ring % 3 === 0 ? '#d9f99d' : '#a3e635';
        ctx.globalAlpha = 0.32 + (ring / 14) * 0.65;
        ctx.lineWidth = s * (ring % 4 === 0 ? 0.008 : 0.0035);
        ctx.beginPath();
        for (let a = 0; a <= 180; a++) {
          const theta = (a / 180) * Math.PI * 2;
          const warp =
            Math.sin(theta * 3 + ring * 0.45) * s * 0.018 +
            Math.cos(theta * 5 - ring * 0.3) * s * 0.01;
          const r = baseR + warp;
          const x = Math.cos(theta) * r;
          const y = Math.sin(theta) * r;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // Technical acid stamp banner
      ctx.fillStyle = '#bef264';
      ctx.fillRect(s * 0.07, s * 0.07, s * 0.86, s * 0.11);
      ctx.fillStyle = '#0c0f0b';
      ctx.font = `700 ${Math.round(s * 0.056)}px "JetBrains Mono", monospace`;
      ctx.fillText('303 OVERDRIVE', s * 0.1, s * 0.146);

      ctx.fillStyle = '#bef264';
      ctx.font = `500 ${Math.round(s * 0.024)}px "JetBrains Mono", monospace`;
      ctx.fillText('VEKTOR ACID // 45 RPM // ACD-303', s * 0.075, s * 0.94);
      break;
    }

    case 'lofi-night': {
      // Cozy Tokyo indigo night sky with warm amber window glow and bokeh
      const nightGrad = ctx.createLinearGradient(0, 0, 0, s);
      nightGrad.addColorStop(0, '#10152b');
      nightGrad.addColorStop(0.58, '#1e254d');
      nightGrad.addColorStop(1, '#121326');
      ctx.fillStyle = nightGrad;
      ctx.fillRect(0, 0, s, s);

      // Soft warm streetlight bokeh circles
      const bokeh = [
        { x: 0.22, y: 0.56, r: 0.11, color: 'rgba(251, 191, 36, 0.32)' },
        { x: 0.75, y: 0.48, r: 0.14, color: 'rgba(244, 114, 182, 0.28)' },
        { x: 0.54, y: 0.66, r: 0.09, color: 'rgba(96, 165, 250, 0.3)' },
        { x: 0.36, y: 0.74, r: 0.07, color: 'rgba(251, 146, 60, 0.4)' },
        { x: 0.82, y: 0.72, r: 0.08, color: 'rgba(253, 224, 71, 0.35)' },
      ];
      for (const b of bokeh) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x * s, b.y * s, b.r * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Stylized midnight apartment skyline silhouette
      ctx.fillStyle = '#0b0e1e';
      const towers = [
        [0.0, 0.54, 0.19, 0.46],
        [0.17, 0.46, 0.2, 0.54],
        [0.36, 0.61, 0.16, 0.39],
        [0.51, 0.42, 0.22, 0.58],
        [0.72, 0.52, 0.28, 0.48],
      ];
      for (const [x, y, w, h] of towers) {
        ctx.fillRect(x * s, y * s, w * s, h * s);
      }

      // Warm amber lit apartment windows
      const rand = seededRandom(2450);
      for (let i = 0; i < 48; i++) {
        const wx = 0.04 + rand() * 0.9;
        const wy = 0.52 + rand() * 0.4;
        ctx.fillStyle = rand() > 0.3 ? 'rgba(253, 211, 118, 0.85)' : 'rgba(251, 146, 60, 0.75)';
        ctx.fillRect(wx * s, wy * s, s * 0.018, s * 0.024);
      }

      // Diagonal soft rain streaks
      ctx.strokeStyle = 'rgba(224, 231, 255, 0.22)';
      ctx.lineWidth = s * 0.0022;
      for (let i = 0; i < 65; i++) {
        const rx = rand() * s;
        const ry = rand() * s;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - s * 0.02, ry + s * 0.075);
        ctx.stroke();
      }

      ctx.fillStyle = '#fef3c7';
      ctx.font = `600 ${Math.round(s * 0.056)}px Inter, sans-serif`;
      ctx.fillText('02:45 AM RAIN', s * 0.08, s * 0.145);
      ctx.fillStyle = '#c7d2fe';
      ctx.font = `500 ${Math.round(s * 0.024)}px "JetBrains Mono", monospace`;
      ctx.fillText('KYOTO TAPE / LFI-045', s * 0.08, s * 0.195);
      drawSubtlePaperGrain(ctx, s, 0.045, 505);
      break;
    }

    case 'ambient-silk': {
      // Soft sculptural pearl, lavender, and blush silk waves
      const baseGrad = ctx.createLinearGradient(0, 0, s, s);
      baseGrad.addColorStop(0, '#f4effa');
      baseGrad.addColorStop(0.5, '#e3d9f5');
      baseGrad.addColorStop(1, '#f7e1ed');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, s, s);

      // Layered atmospheric silk folds
      const waves = [
        { y: 0.32, amp: 0.09, c1: 'rgba(183, 156, 237, 0.55)', c2: 'rgba(244, 182, 212, 0.4)' },
        { y: 0.5, amp: 0.11, c1: 'rgba(147, 178, 245, 0.45)', c2: 'rgba(216, 180, 254, 0.5)' },
        { y: 0.68, amp: 0.08, c1: 'rgba(255, 255, 255, 0.72)', c2: 'rgba(232, 213, 247, 0.55)' },
      ];
      for (let idx = 0; idx < waves.length; idx++) {
        const w = waves[idx];
        const wg = ctx.createLinearGradient(0, w.y * s - s * 0.2, s, w.y * s + s * 0.25);
        wg.addColorStop(0, w.c1);
        wg.addColorStop(1, w.c2);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(0, s);
        for (let x = 0; x <= s; x += s / 40) {
          const t = x / s;
          const y =
            w.y * s +
            Math.sin(t * Math.PI * 2 + idx * 1.4) * w.amp * s +
            Math.cos(t * Math.PI * 3.5 + idx) * (w.amp * 0.35) * s;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(s, s);
        ctx.closePath();
        ctx.fill();
      }

      // Floating minimalist alabaster orb
      const orbGrad = ctx.createRadialGradient(
        s * 0.46,
        s * 0.44,
        s * 0.02,
        s * 0.5,
        s * 0.5,
        s * 0.2
      );
      orbGrad.addColorStop(0, '#ffffff');
      orbGrad.addColorStop(0.65, '#ece6f8');
      orbGrad.addColorStop(1, 'rgba(196, 181, 253, 0.25)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.5, s * 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#252136';
      ctx.font = `italic 400 ${Math.round(s * 0.085)}px "Instrument Serif", Georgia, serif`;
      ctx.fillText('Soft Permanence', s * 0.085, s * 0.16);
      ctx.fillStyle = '#5c5575';
      ctx.font = `500 ${Math.round(s * 0.022)}px "JetBrains Mono", monospace`;
      ctx.fillText('SOLA DRIFT  /  AMB-112', s * 0.09, s * 0.21);
      drawSubtlePaperGrain(ctx, s, 0.04, 606);
      break;
    }
  }

  return canvas;
}

/**
 * Returns a cached PNG DataURL thumbnail for any of the 8 built-in cover artwork presets.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function getArtworkPresetThumbnail(presetId: ArtworkPresetId, size = 240): string {
  const key = `${presetId}:${size}`;
  const cached = thumbnailCache.get(key);
  if (cached) return cached;

  const canvas = renderArtworkPresetToCanvas(presetId, size);
  const url = canvas.toDataURL('image/png');
  thumbnailCache.set(key, url);
  return url;
}

/**
 * Generates a high-resolution circular Vinyl LP center paper label displaying custom metadata.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createVinylLabelCanvas(
  metadata: MockupMetadata,
  vinylSpec: VinylColorSpec,
  size = 1024
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.49;

  // Warm archival paper disc base
  ctx.fillStyle = '#f6f3ec';
  ctx.fillRect(0, 0, size, size);

  // Colored editorial top hemisphere accent linked to chosen vinyl finish
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = vinylSpec.swatchHex === '#15151a' ? '#1c1c24' : vinylSpec.swatchHex;
  ctx.fill();
  ctx.restore();

  // Concentric Swiss rings
  ctx.strokeStyle = 'rgba(20, 20, 24, 0.22)';
  ctx.lineWidth = size * 0.005;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(20, 20, 24, 0.14)';
  ctx.lineWidth = size * 0.003;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  // Horizontal divider across center spindle line
  ctx.fillStyle = '#141418';
  ctx.fillRect(size * 0.08, cy - size * 0.004, size * 0.84, size * 0.008);

  // Upper hemisphere text (Artist + Catalog)
  const lightAccent =
    vinylSpec.id === 'clear-splatter' ||
    vinylSpec.id === 'mint-pastel' ||
    vinylSpec.id === 'marble' ||
    vinylSpec.id === 'gold-foil';

  ctx.textAlign = 'center';
  ctx.fillStyle = lightAccent ? '#141418' : '#f8f7fb';
  ctx.font = `700 ${Math.round(size * 0.052)}px Inter, sans-serif`;
  ctx.fillText((metadata.artistName || 'ARTIST NAME').toUpperCase().slice(0, 22), cx, cy - size * 0.2);

  ctx.font = `500 ${Math.round(size * 0.03)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = lightAccent ? 'rgba(20,20,24,0.72)' : 'rgba(255,255,255,0.78)';
  ctx.fillText((metadata.catalogNumber || 'CAT-001').toUpperCase().slice(0, 16), cx, cy - size * 0.115);

  // Lower hemisphere text (Album Title + RPM technical mark)
  ctx.fillStyle = '#141418';
  ctx.font = `700 ${Math.round(size * 0.048)}px Inter, sans-serif`;
  ctx.fillText((metadata.albumTitle || 'ALBUM TITLE').toUpperCase().slice(0, 24), cx, cy + size * 0.17);

  ctx.fillStyle = '#4f4f5e';
  ctx.font = `500 ${Math.round(size * 0.026)}px "JetBrains Mono", monospace`;
  ctx.fillText('SIDE A  /  33 1/3 RPM  /  STEREO', cx, cy + size * 0.255);

  ctx.font = `500 ${Math.round(size * 0.02)}px "JetBrains Mono", monospace`;
  ctx.fillText((metadata.spineLabel || 'LIMITED PRESSING').toUpperCase().slice(0, 28), cx, cy + size * 0.33);

  // Center spindle hole visual shadow ring
  ctx.fillStyle = '#18181f';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.042, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

/**
 * Generates radial micro-groove bump and roughness maps for authentic light-catching LP grooves.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createVinylGrooveMaps(size = 1024): {
  bumpCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
} {
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = size;
  roughnessCanvas.height = size;
  const rCtx = roughnessCanvas.getContext('2d');

  if (!bCtx || !rCtx) {
    return { bumpCanvas, roughnessCanvas };
  }

  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.49;
  const innerR = size * 0.18;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#404040';
  rCtx.fillRect(0, 0, size, size);

  // Track silent bands (3 distinct LP song bands with smooth glossy gaps between them)
  const silentBands = [0.46, 0.68, 0.85];

  for (let radius = innerR; radius < maxR; radius += 1.65) {
    const t = (radius - innerR) / (maxR - innerR);
    const inSilentGap = silentBands.some((band) => Math.abs(t - band) < 0.015);
    const wave = inSilentGap ? 0.15 : Math.sin(radius * 2.15) * 0.5 + 0.5;
    const bumpShade = Math.round(70 + wave * 145);
    bCtx.strokeStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
    bCtx.lineWidth = 1.15;
    bCtx.beginPath();
    bCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    bCtx.stroke();

    // Grooves have micro-roughness while silent gaps are mirror-smooth glossy
    const roughShade = inSilentGap ? 28 : Math.round(58 + (1 - wave) * 65);
    rCtx.strokeStyle = `rgb(${roughShade},${roughShade},${roughShade})`;
    rCtx.lineWidth = 1.25;
    rCtx.beginPath();
    rCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    rCtx.stroke();
  }

  // Anisotropic-like radial sheen quadrants in roughness map so light forms iconic bowtie gleams
  const sheenGrad = rCtx.createConicGradient(0, cx, cy);
  sheenGrad.addColorStop(0.0, 'rgba(255,255,255,0.18)');
  sheenGrad.addColorStop(0.25, 'rgba(0,0,0,0.22)');
  sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  sheenGrad.addColorStop(0.75, 'rgba(0,0,0,0.22)');
  sheenGrad.addColorStop(1.0, 'rgba(255,255,255,0.18)');
  rCtx.fillStyle = sheenGrad;
  rCtx.beginPath();
  rCtx.arc(cx, cy, maxR, 0, Math.PI * 2);
  rCtx.fill();

  return { bumpCanvas, roughnessCanvas };
}

/**
 * Generates procedural splatter or marble albedo textures for specialty collector vinyl finishes.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createVinylPatternCanvas(
  spec: VinylColorSpec,
  size = 1024
): HTMLCanvasElement | null {
  if (spec.pattern === 'solid') return null;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  const rand = seededRandom(spec.pattern === 'splatter' ? 9123 : 4517);

  ctx.fillStyle = spec.baseHex;
  ctx.fillRect(0, 0, size, size);

  if (spec.pattern === 'splatter') {
    const colors = [spec.accentHex ?? '#ec4899', spec.accentHex2 ?? '#38bdf8', '#a855f7'];
    for (let i = 0; i < 65; i++) {
      const angle = rand() * Math.PI * 2;
      const startR = size * (0.12 + rand() * 0.14);
      const endR = size * (0.3 + rand() * 0.22);
      const width = size * (0.008 + rand() * 0.022);
      ctx.strokeStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.65 + rand() * 0.3;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * startR, cy + Math.sin(angle) * startR);
      ctx.lineTo(cx + Math.cos(angle) * endR, cy + Math.sin(angle) * endR);
      ctx.stroke();
    }
  } else if (spec.pattern === 'marble') {
    const veinDark = spec.accentHex ?? '#524d66';
    const veinLight = spec.accentHex2 ?? '#f8f6fc';
    for (let i = 0; i < 42; i++) {
      const startX = rand() * size;
      const startY = rand() * size;
      ctx.strokeStyle = i % 2 === 0 ? veinDark : veinLight;
      ctx.globalAlpha = 0.24 + rand() * 0.34;
      ctx.lineWidth = size * (0.015 + rand() * 0.045);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(
        rand() * size,
        rand() * size,
        rand() * size,
        rand() * size,
        rand() * size,
        rand() * size
      );
      ctx.stroke();
    }
  }

  return canvas;
}

/**
 * Generates a vertical sleeve or product box spine texture displaying catalog and artist text.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createSpineCanvas(
  metadata: MockupMetadata,
  bgHex = '#191922',
  fgHex = '#f5f4f8'
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = fgHex;
  ctx.font = '700 32px Inter, sans-serif';
  const mainLine = `${(metadata.artistName || 'ARTIST').toUpperCase()}  /  ${(
    metadata.albumTitle || 'ALBUM'
  ).toUpperCase()}`;
  ctx.fillText(mainLine.slice(0, 44), 0, -24);

  ctx.fillStyle = 'rgba(245,244,248,0.68)';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  const subLine = `${(metadata.catalogNumber || 'CAT-001').toUpperCase()}  |  ${(
    metadata.spineLabel || 'LIMITED EDITION'
  ).toUpperCase()}`;
  ctx.fillText(subLine.slice(0, 48), 0, 26);

  ctx.restore();
  return canvas;
}

/**
 * Generates an editorial back-sleeve texture with stylized tracklist, metadata, and barcode.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createBackSleeveCanvas(
  metadata: MockupMetadata,
  size = 1024
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#17171f';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  ctx.strokeRect(size * 0.07, size * 0.07, size * 0.86, size * 0.86);

  ctx.fillStyle = '#f8f7fc';
  ctx.font = `700 ${Math.round(size * 0.05)}px Inter, sans-serif`;
  ctx.fillText((metadata.albumTitle || 'ALBUM TITLE').toUpperCase().slice(0, 24), size * 0.11, size * 0.18);

  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = `500 ${Math.round(size * 0.026)}px "JetBrains Mono", monospace`;
  ctx.fillText(
    `${(metadata.artistName || 'ARTIST').toUpperCase()}  /  ${(metadata.catalogNumber || 'CAT-001').toUpperCase()}`,
    size * 0.11,
    size * 0.235
  );

  // Stylized Side A / Side B tracklist
  const tracksA = ['A1  PROLOGUE IN ANALOG', 'A2  GLASS HORIZON', 'A3  MIDNIGHT TELEMETRY', 'A4  STATIC BLOOM'];
  const tracksB = ['B1  SILVER GROOVE', 'B2  NOCTURNE TAPE', 'B3  PRISM DRIFT', 'B4  CLOSING SIGNAL'];

  ctx.fillStyle = '#ffffff';
  ctx.font = `600 ${Math.round(size * 0.022)}px "JetBrains Mono", monospace`;
  ctx.fillText('SIDE A', size * 0.11, size * 0.35);
  ctx.fillText('SIDE B', size * 0.54, size * 0.35);

  ctx.fillStyle = 'rgba(255,255,255,0.74)';
  ctx.font = `400 ${Math.round(size * 0.021)}px "JetBrains Mono", monospace`;
  tracksA.forEach((line, idx) => {
    ctx.fillText(line, size * 0.11, size * (0.41 + idx * 0.055));
  });
  tracksB.forEach((line, idx) => {
    ctx.fillText(line, size * 0.54, size * (0.41 + idx * 0.055));
  });

  // Footer edition line
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = `500 ${Math.round(size * 0.02)}px "JetBrains Mono", monospace`;
  ctx.fillText((metadata.spineLabel || 'PRESSED IN 180G AUDIOPHILE VINYL').toUpperCase(), size * 0.11, size * 0.84);

  // Crisp Swiss barcode graphic in bottom-right
  const bx = size * 0.69;
  const by = size * 0.77;
  const bw = size * 0.19;
  const bh = size * 0.11;
  ctx.fillStyle = '#f8f7fc';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#141418';
  const rand = seededRandom(3345);
  let cursor = bx + 12;
  while (cursor < bx + bw - 14) {
    const barW = 2 + Math.floor(rand() * 5);
    ctx.fillRect(cursor, by + 10, barW, bh - 26);
    cursor += barW + 2 + Math.floor(rand() * 4);
  }

  return canvas;
}

/**
 * Generates a retro printed paper J-card sticker label for the Transparent Cassette shell.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createCassetteLabelCanvas(
  artworkSource: CanvasImageSource,
  metadata: MockupMetadata
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Warm archival sticker paper background
  ctx.fillStyle = '#f6f2ea';
  ctx.fillRect(0, 0, 1024, 512);

  // Top artwork strip cropped crisply across upper half
  ctx.save();
  ctx.beginPath();
  ctx.rect(24, 24, 976, 178);
  ctx.clip();
  ctx.drawImage(artworkSource, 24, -180, 976, 976);
  ctx.restore();

  // Subtle dark tint overlay for high-legibility title band
  ctx.fillStyle = 'rgba(18, 18, 24, 0.45)';
  ctx.fillRect(24, 146, 976, 56);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Inter, sans-serif';
  ctx.fillText((metadata.albumTitle || 'ALBUM TITLE').toUpperCase().slice(0, 28), 46, 185);

  ctx.textAlign = 'right';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText((metadata.catalogNumber || 'CAT-001').toUpperCase().slice(0, 14), 978, 183);

  // Side A badge & technical cassette indicators around center tape window
  ctx.textAlign = 'left';
  ctx.fillStyle = '#141418';
  ctx.font = '700 44px Inter, sans-serif';
  ctx.fillText('A', 46, 272);

  ctx.font = '600 24px Inter, sans-serif';
  ctx.fillText((metadata.artistName || 'ARTIST NAME').toUpperCase().slice(0, 26), 112, 256);

  ctx.fillStyle = '#525263';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText((metadata.spineLabel || 'CHROME TYPE II / 60 MIN').toUpperCase().slice(0, 34), 112, 286);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#141418';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('DOLBY NR  /  C-60', 978, 268);

  // Subtle ruled tape index line at bottom
  ctx.strokeStyle = 'rgba(20,20,24,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 466);
  ctx.lineTo(982, 466);
  ctx.stroke();

  return canvas;
}

/**
 * Generates the front face of a collectible Graded Holographic Foil Card with cover art,
 * metallic border trim, edition seal, and custom metadata nameplate.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createHoloCardFrontCanvas(
  artworkSource: CanvasImageSource,
  metadata: MockupMetadata,
  accentHex: string
): HTMLCanvasElement {
  const w = 900;
  const h = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Metallic silver-pearl outer border frame
  const frameGrad = ctx.createLinearGradient(0, 0, w, h);
  frameGrad.addColorStop(0, '#e5e7f2');
  frameGrad.addColorStop(0.35, '#cfd3e6');
  frameGrad.addColorStop(0.7, '#eef1fa');
  frameGrad.addColorStop(1, '#bcc2d9');
  ctx.fillStyle = frameGrad;
  ctx.fillRect(0, 0, w, h);

  // Dark collector card inner body
  ctx.fillStyle = '#14151e';
  ctx.fillRect(36, 36, w - 72, h - 72);

  // Top header bar with artist and edition pill
  ctx.fillStyle = '#f8f8fc';
  ctx.font = '700 34px Inter, sans-serif';
  ctx.fillText((metadata.artistName || 'ARTIST').toUpperCase().slice(0, 18), 72, 114);

  ctx.textAlign = 'right';
  ctx.fillStyle = accentHex === '#15151a' ? '#a5b4fc' : accentHex;
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText((metadata.catalogNumber || 'HOL-777').toUpperCase().slice(0, 14), w - 72, 112);

  // Square cover art viewport with crisp metallic bezel
  const artX = 68;
  const artY = 148;
  const artSize = w - 136;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(artX - 3, artY - 3, artSize + 6, artSize + 6);
  ctx.drawImage(artworkSource, artX, artY, artSize, artSize);

  // Lower metallic nameplate plaque
  const plateY = artY + artSize + 36;
  const plateH = h - plateY - 68;
  const plateGrad = ctx.createLinearGradient(68, plateY, w - 68, plateY + plateH);
  plateGrad.addColorStop(0, '#1e2030');
  plateGrad.addColorStop(1, '#12131c');
  ctx.fillStyle = plateGrad;
  ctx.fillRect(68, plateY, artSize, plateH);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(68, plateY, artSize, plateH);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 42px Inter, sans-serif';
  ctx.fillText((metadata.albumTitle || 'EDITION CARD').toUpperCase().slice(0, 22), 98, plateY + 76);

  ctx.fillStyle = '#b6bad1';
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText((metadata.spineLabel || 'PRISMATIC HOLO FOIL').toUpperCase().slice(0, 32), 98, plateY + 132);

  ctx.fillStyle = '#8b90ad';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('AUTHENTICATED ARCHIVE  //  GEM MINT 10', 98, plateY + plateH - 36);

  return canvas;
}

/**
 * Generates the top grading plaque label inside the clear acrylic slab of the Holo Card.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createSlabHeaderCanvas(metadata: MockupMetadata): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#f6f5fa';
  ctx.fillRect(0, 0, 768, 160);

  ctx.fillStyle = '#141418';
  ctx.fillRect(0, 0, 768, 22);
  ctx.fillRect(0, 138, 768, 22);

  // Right GEM MT 10 badge box
  ctx.fillStyle = '#141418';
  ctx.fillRect(618, 30, 124, 100);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('GEM MT', 680, 62);
  ctx.font = '700 46px Inter, sans-serif';
  ctx.fillText('10', 680, 114);

  // Left technical grading text
  ctx.textAlign = 'left';
  ctx.fillStyle = '#141418';
  ctx.font = '700 26px Inter, sans-serif';
  ctx.fillText(
    `${(metadata.artistName || 'ARTIST').toUpperCase()} - ${(metadata.albumTitle || 'EDITION').toUpperCase()}`.slice(
      0,
      34
    ),
    28,
    74
  );

  ctx.fillStyle = '#525263';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `CERT #${(metadata.catalogNumber || 'HOL-777').toUpperCase()}  /  HOLOGRAPHIC FOIL`,
    28,
    112
  );

  return canvas;
}

/**
 * Generates a fine geometric holographic micro-prism roughness texture for the Foil Card.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function createHoloPrismRoughnessCanvas(size = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#484848';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const diag = ((x + y) / step) % 4;
      const shade = 36 + diag * 32;
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y);
      ctx.lineTo(x + step / 2, y + step);
      ctx.closePath();
      ctx.fill();
    }
  }
  return canvas;
}
