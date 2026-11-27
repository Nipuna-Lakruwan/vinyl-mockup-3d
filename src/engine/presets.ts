/*
 * File: src/engine/presets.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Curated physical material catalogs, 4 mockup model specifications, 7 vinyl/shell
 *              color finishes, 6 studio backdrop and lighting rigs, 5 spherical camera presets,
 *              and 8 procedural album/card artwork definitions with matched editorial metadata.
 */

import type {
  ArtworkPresetId,
  BackdropPresetId,
  CameraPresetId,
  CameraSpherical,
  MockupMetadata,
  MockupModelId,
  StudioParams,
  StudioState,
  VinylColorId,
} from '../types/studio';

export interface ModelSpec {
  id: MockupModelId;
  name: string;
  shortName: string;
  subtitle: string;
  slideLabel: string;
  spinLabel: string;
}

export interface VinylColorSpec {
  id: VinylColorId;
  name: string;
  swatchHex: string;
  swatchSecondaryHex?: string;
  baseHex: string;
  emissiveHex: string;
  roughness: number;
  metalness: number;
  transmission: number;
  opacity: number;
  clearcoatBoost: number;
  pattern: 'solid' | 'splatter' | 'marble';
  accentHex?: string;
  accentHex2?: string;
}

export interface BackdropSpec {
  id: BackdropPresetId;
  name: string;
  cssBackground: string;
  sceneHex: string | null;
  isDark: boolean;
  isTransparent: boolean;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  shadowOpacity: number;
  swatchCss: string;
}

export interface CameraPresetSpec {
  id: CameraPresetId;
  name: string;
  shortName: string;
  spherical: CameraSpherical;
  enableAutoTurntable?: boolean;
}

export interface ArtworkPresetSpec {
  id: ArtworkPresetId;
  name: string;
  genre: string;
  palette: [string, string, string];
  defaultMetadata: MockupMetadata;
  recommendedVinyl: VinylColorId;
}

export const MODEL_CATALOG: ModelSpec[] = [
  {
    id: 'vinyl-lp',
    name: 'Vinyl LP + Sleeve',
    shortName: 'Vinyl LP',
    subtitle: '180g grooved disc & matte gatefold',
    slideLabel: 'Disc Slide Out',
    spinLabel: 'Turntable Spin',
  },
  {
    id: 'cassette',
    name: 'Transparent Cassette',
    shortName: 'Cassette',
    subtitle: 'Clear polycarbonate shell & tape reels',
    slideLabel: 'Case Slide Out',
    spinLabel: 'Reel Wind Speed',
  },
  {
    id: 'holo-card',
    name: 'Holographic Foil Card',
    shortName: 'Holo Card',
    subtitle: 'Graded acrylic slab & prismatic foil',
    slideLabel: 'Slab Reveal',
    spinLabel: 'Prism Shimmer',
  },
  {
    id: 'product-box',
    name: '3D Product Box',
    shortName: 'Product Box',
    subtitle: 'Telescopic luxury packaging & foil trim',
    slideLabel: 'Lid Lift Open',
    spinLabel: 'Showcase Drift',
  },
];

export const VINYL_COLOR_PRESETS: VinylColorSpec[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Black',
    swatchHex: '#15151a',
    baseHex: '#141418',
    emissiveHex: '#050508',
    roughness: 0.24,
    metalness: 0.14,
    transmission: 0.0,
    opacity: 1.0,
    clearcoatBoost: 1.0,
    pattern: 'solid',
  },
  {
    id: 'ruby',
    name: 'Translucent Ruby',
    swatchHex: '#a31639',
    swatchSecondaryHex: '#e11d48',
    baseHex: '#b31237',
    emissiveHex: '#2c020c',
    roughness: 0.18,
    metalness: 0.08,
    transmission: 0.44,
    opacity: 0.9,
    clearcoatBoost: 1.0,
    pattern: 'solid',
  },
  {
    id: 'clear-splatter',
    name: 'Clear Splatter',
    swatchHex: '#e6e8f2',
    swatchSecondaryHex: '#ec4899',
    baseHex: '#dde3ee',
    emissiveHex: '#0c0d14',
    roughness: 0.15,
    metalness: 0.05,
    transmission: 0.56,
    opacity: 0.84,
    clearcoatBoost: 1.0,
    pattern: 'splatter',
    accentHex: '#ec4899',
    accentHex2: '#38bdf8',
  },
  {
    id: 'cobalt',
    name: 'Electric Cobalt',
    swatchHex: '#1d4ed8',
    swatchSecondaryHex: '#3b82f6',
    baseHex: '#1e40af',
    emissiveHex: '#08153d',
    roughness: 0.19,
    metalness: 0.12,
    transmission: 0.38,
    opacity: 0.92,
    clearcoatBoost: 1.0,
    pattern: 'solid',
  },
  {
    id: 'gold-foil',
    name: 'Gold Foil',
    swatchHex: '#c99b3b',
    swatchSecondaryHex: '#f4d378',
    baseHex: '#d4a644',
    emissiveHex: '#241803',
    roughness: 0.22,
    metalness: 0.78,
    transmission: 0.0,
    opacity: 1.0,
    clearcoatBoost: 0.95,
    pattern: 'solid',
  },
  {
    id: 'mint-pastel',
    name: 'Mint Pastel',
    swatchHex: '#7ad8bd',
    swatchSecondaryHex: '#bbf2e2',
    baseHex: '#7ed9be',
    emissiveHex: '#091f19',
    roughness: 0.28,
    metalness: 0.06,
    transmission: 0.18,
    opacity: 0.97,
    clearcoatBoost: 0.9,
    pattern: 'solid',
  },
  {
    id: 'marble',
    name: 'Marble',
    swatchHex: '#d9d5e2',
    swatchSecondaryHex: '#635d73',
    baseHex: '#d4d0dd',
    emissiveHex: '#0b0a10',
    roughness: 0.25,
    metalness: 0.1,
    transmission: 0.08,
    opacity: 0.98,
    clearcoatBoost: 1.0,
    pattern: 'marble',
    accentHex: '#4f4a60',
    accentHex2: '#f4f1f8',
  },
];

export const BACKDROP_PRESETS: BackdropSpec[] = [
  {
    id: 'soft-lavender',
    name: 'Soft Lavender',
    cssBackground:
      'radial-gradient(circle at 18% 20%, rgba(235, 224, 248, 0.95) 0%, transparent 50%), radial-gradient(circle at 84% 22%, rgba(217, 226, 249, 0.9) 0%, transparent 50%), radial-gradient(circle at 50% 88%, rgba(242, 228, 244, 0.88) 0%, transparent 55%), #eeebf4',
    sceneHex: '#ece9f3',
    isDark: false,
    isTransparent: false,
    keyColor: '#fffaf5',
    keyIntensity: 2.35,
    fillColor: '#d9e3ff',
    fillIntensity: 1.15,
    rimColor: '#f3d9ff',
    rimIntensity: 1.35,
    ambientColor: '#f5f2fc',
    ambientIntensity: 0.82,
    shadowOpacity: 0.19,
    swatchCss: 'linear-gradient(135deg, #ebe0f8, #d9e2f9)',
  },
  {
    id: 'gallery-white',
    name: 'Gallery White',
    cssBackground:
      'radial-gradient(circle at 50% 35%, #ffffff 0%, #f5f5f7 68%, #ececef 100%)',
    sceneHex: '#f6f6f8',
    isDark: false,
    isTransparent: false,
    keyColor: '#ffffff',
    keyIntensity: 2.45,
    fillColor: '#eef2f9',
    fillIntensity: 1.25,
    rimColor: '#ffffff',
    rimIntensity: 1.2,
    ambientColor: '#ffffff',
    ambientIntensity: 0.9,
    shadowOpacity: 0.15,
    swatchCss: 'linear-gradient(135deg, #ffffff, #e6e7ec)',
  },
  {
    id: 'dark-obsidian',
    name: 'Dark Obsidian',
    cssBackground:
      'radial-gradient(circle at 50% 35%, #232430 0%, #13131a 62%, #0a0a0e 100%)',
    sceneHex: '#121218',
    isDark: true,
    isTransparent: false,
    keyColor: '#f8f4ff',
    keyIntensity: 2.65,
    fillColor: '#9eb4ff',
    fillIntensity: 0.85,
    rimColor: '#e2d4ff',
    rimIntensity: 2.2,
    ambientColor: '#a6a8c4',
    ambientIntensity: 0.42,
    shadowOpacity: 0.42,
    swatchCss: 'linear-gradient(135deg, #272836, #0d0d12)',
  },
  {
    id: 'sunset-studio',
    name: 'Sunset Studio',
    cssBackground:
      'radial-gradient(circle at 22% 24%, rgba(255, 214, 184, 0.9) 0%, transparent 52%), radial-gradient(circle at 82% 76%, rgba(244, 186, 212, 0.88) 0%, transparent 54%), #f6e7e1',
    sceneHex: '#f3e3dd',
    isDark: false,
    isTransparent: false,
    keyColor: '#ffd6ad',
    keyIntensity: 2.55,
    fillColor: '#f9c2d6',
    fillIntensity: 1.2,
    rimColor: '#ff9b73',
    rimIntensity: 1.85,
    ambientColor: '#fff1e6',
    ambientIntensity: 0.78,
    shadowOpacity: 0.22,
    swatchCss: 'linear-gradient(135deg, #ffd4b2, #f1a7c4)',
  },
  {
    id: 'neon-rim',
    name: 'Neon Rim',
    cssBackground:
      'radial-gradient(circle at 20% 25%, rgba(45, 24, 92, 0.92) 0%, transparent 52%), radial-gradient(circle at 82% 78%, rgba(16, 68, 96, 0.86) 0%, transparent 52%), #0d0d16',
    sceneHex: '#10101c',
    isDark: true,
    isTransparent: false,
    keyColor: '#f2f7ff',
    keyIntensity: 2.15,
    fillColor: '#22d3ee',
    fillIntensity: 1.65,
    rimColor: '#f43f8e',
    rimIntensity: 2.75,
    ambientColor: '#9080c8',
    ambientIntensity: 0.45,
    shadowOpacity: 0.46,
    swatchCss: 'linear-gradient(135deg, #f43f8e, #22d3ee)',
  },
  {
    id: 'transparent',
    name: 'Transparent PNG',
    cssBackground: '',
    sceneHex: null,
    isDark: false,
    isTransparent: true,
    keyColor: '#fffaf5',
    keyIntensity: 2.4,
    fillColor: '#dfe7ff',
    fillIntensity: 1.2,
    rimColor: '#f4e4ff',
    rimIntensity: 1.45,
    ambientColor: '#f8f7fc',
    ambientIntensity: 0.85,
    shadowOpacity: 0.2,
    swatchCss:
      'repeating-conic-gradient(#d8d6e2 0% 25%, #ffffff 0% 50%) 50% / 10px 10px',
  },
];

export const CAMERA_PRESETS: CameraPresetSpec[] = [
  {
    id: 'hero',
    name: 'Hero 3/4',
    shortName: 'Hero 3/4',
    spherical: { azimuth: -0.42, polar: 1.38, distance: 6.45, targetY: 0.05 },
  },
  {
    id: 'front',
    name: 'Front Flat',
    shortName: 'Front',
    spherical: { azimuth: 0.0, polar: 1.54, distance: 6.1, targetY: 0.02 },
  },
  {
    id: 'isometric',
    name: 'Side Isometric',
    shortName: 'Isometric',
    spherical: { azimuth: 0.72, polar: 1.12, distance: 6.9, targetY: 0.06 },
  },
  {
    id: 'dramatic-low',
    name: 'Dramatic Low',
    shortName: 'Low Angle',
    spherical: { azimuth: -0.58, polar: 1.68, distance: 5.75, targetY: 0.16 },
  },
  {
    id: 'showcase',
    name: 'Spinning Showcase',
    shortName: 'Showcase',
    spherical: { azimuth: -0.3, polar: 1.32, distance: 6.75, targetY: 0.04 },
    enableAutoTurntable: true,
  },
];

export const ARTWORK_PRESETS: ArtworkPresetSpec[] = [
  {
    id: 'synthwave-lp',
    name: 'Synthwave LP',
    genre: 'Electronic / Outrun',
    palette: ['#1a1033', '#ff3d81', '#38bdf8'],
    recommendedVinyl: 'ruby',
    defaultMetadata: {
      artistName: 'KAITO WAVE',
      albumTitle: 'MIDNIGHT TELEMETRY',
      catalogNumber: 'SYN-084',
      spineLabel: 'ANALOG EDITION 180G',
    },
  },
  {
    id: 'jazz-blue-note',
    name: 'Jazz Blue Note',
    genre: 'Hard Bop / Swiss Mono',
    palette: ['#0c2754', '#2563eb', '#f4efe6'],
    recommendedVinyl: 'cobalt',
    defaultMetadata: {
      artistName: 'MILES & QUARTET',
      albumTitle: 'BLUE MERIDIAN',
      catalogNumber: 'BLN-419',
      spineLabel: 'STEREO HIGH FIDELITY',
    },
  },
  {
    id: 'brutalist-mono',
    name: 'Brutalist Mono',
    genre: 'Experimental / Swiss Grid',
    palette: ['#141418', '#e8e6df', '#ff4d2e'],
    recommendedVinyl: 'obsidian',
    defaultMetadata: {
      artistName: 'STUDIO KVADRAT',
      albumTitle: 'FORM 09 / CONCRETE',
      catalogNumber: 'MON-009',
      spineLabel: 'FIRST PRESSING 001/500',
    },
  },
  {
    id: 'cosmic-hologram',
    name: 'Cosmic Hologram',
    genre: 'Prism / Collectible',
    palette: ['#18122b', '#a855f7', '#22d3ee'],
    recommendedVinyl: 'clear-splatter',
    defaultMetadata: {
      artistName: 'AETHER FOIL',
      albumTitle: 'PRISM HORIZON',
      catalogNumber: 'HOL-777',
      spineLabel: 'HOLOGRAPHIC EDITION',
    },
  },
  {
    id: 'indie-botanical',
    name: 'Indie Botanical',
    genre: 'Chamber Folk / Organic',
    palette: ['#f3ede2', '#3f6a58', '#c96f4b'],
    recommendedVinyl: 'mint-pastel',
    defaultMetadata: {
      artistName: 'CLARA VALE',
      albumTitle: 'SOLSTICE FERN',
      catalogNumber: 'BOT-204',
      spineLabel: 'PRESSED ON ECO VINYL',
    },
  },
  {
    id: 'acid-techno',
    name: 'Acid Techno',
    genre: 'Club / Modular 303',
    palette: ['#0d0f0c', '#bef264', '#4d7c0f'],
    recommendedVinyl: 'obsidian',
    defaultMetadata: {
      artistName: 'VEKTOR ACID',
      albumTitle: '303 OVERDRIVE',
      catalogNumber: 'ACD-303',
      spineLabel: '45 RPM CLUB MASTER',
    },
  },
  {
    id: 'lofi-night',
    name: 'Lo-Fi Night',
    genre: 'Beats / Nocturne Tape',
    palette: ['#171c36', '#f59e0b', '#6366f1'],
    recommendedVinyl: 'gold-foil',
    defaultMetadata: {
      artistName: 'KYOTO TAPE',
      albumTitle: '02:45 AM RAIN',
      catalogNumber: 'LFI-045',
      spineLabel: 'LATE NIGHT SESSION',
    },
  },
  {
    id: 'ambient-silk',
    name: 'Ambient Silk',
    genre: 'Ambient / Minimal',
    palette: ['#e9e2f4', '#b79ced', '#f2b5d4'],
    recommendedVinyl: 'marble',
    defaultMetadata: {
      artistName: 'SOLA DRIFT',
      albumTitle: 'SOFT PERMANENCE',
      catalogNumber: 'AMB-112',
      spineLabel: 'DELUXE GATEFOLD LP',
    },
  },
];

export const DEFAULT_STUDIO_PARAMS: StudioParams = {
  discSlide: 0.62,
  spinSpeed: 0.72,
  holoSheen: 0.45,
  clearcoatGloss: 0.85,
  lightAngle: 42,
  exposure: 1.15,
  cameraTilt: 0,
  autoTurntable: false,
};

export const DEFAULT_STUDIO_STATE: StudioState = {
  model: 'vinyl-lp',
  vinylColor: 'ruby',
  backdrop: 'soft-lavender',
  cameraPreset: 'hero',
  artworkPresetId: 'synthwave-lp',
  customArtworkUrl: null,
  customArtworkName: null,
  metadata: { ...ARTWORK_PRESETS[0].defaultMetadata },
  params: { ...DEFAULT_STUDIO_PARAMS },
};

export function getVinylColorSpec(id: VinylColorId): VinylColorSpec {
  return VINYL_COLOR_PRESETS.find((item) => item.id === id) ?? VINYL_COLOR_PRESETS[0];
}

export function getBackdropSpec(id: BackdropPresetId): BackdropSpec {
  return BACKDROP_PRESETS.find((item) => item.id === id) ?? BACKDROP_PRESETS[0];
}

export function getCameraPresetSpec(id: CameraPresetId): CameraPresetSpec {
  return CAMERA_PRESETS.find((item) => item.id === id) ?? CAMERA_PRESETS[0];
}

export function getArtworkPresetSpec(id: ArtworkPresetId): ArtworkPresetSpec {
  return ARTWORK_PRESETS.find((item) => item.id === id) ?? ARTWORK_PRESETS[0];
}

export function getModelSpec(id: MockupModelId): ModelSpec {
  return MODEL_CATALOG.find((item) => item.id === id) ?? MODEL_CATALOG[0];
}
