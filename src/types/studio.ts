/*
 * File: src/types/studio.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Central TypeScript domain types for Vinyl Mockup 3D Studio covering the four
 *              3D physical mockup models, seven vinyl/material finishes, six studio backdrops,
 *              five camera angle presets, eight procedural cover artworks, scene optics parameters,
 *              and snapshot history records.
 */

export type MockupModelId = 'vinyl-lp' | 'cassette' | 'holo-card' | 'product-box';

export type VinylColorId =
  | 'obsidian'
  | 'ruby'
  | 'clear-splatter'
  | 'cobalt'
  | 'gold-foil'
  | 'mint-pastel'
  | 'marble';

export type BackdropPresetId =
  | 'soft-lavender'
  | 'gallery-white'
  | 'dark-obsidian'
  | 'sunset-studio'
  | 'neon-rim'
  | 'transparent';

export type CameraPresetId =
  | 'hero'
  | 'front'
  | 'isometric'
  | 'dramatic-low'
  | 'showcase';

export type ArtworkPresetId =
  | 'synthwave-lp'
  | 'jazz-blue-note'
  | 'brutalist-mono'
  | 'cosmic-hologram'
  | 'indie-botanical'
  | 'acid-techno'
  | 'lofi-night'
  | 'ambient-silk';

export interface MockupMetadata {
  artistName: string;
  albumTitle: string;
  catalogNumber: string;
  spineLabel: string;
}

export interface StudioParams {
  /** Normalized slide distance (0.0 tucked inside to 1.0 fully extended) */
  discSlide: number;
  /** Rotational speed multiplier for spinning LP disc or cassette reels (0.0 to 2.5) */
  spinSpeed: number;
  /** Iridescent holographic sheen intensity (0.0 to 1.0) */
  holoSheen: number;
  /** Physical clearcoat surface gloss intensity (0.0 to 1.0) */
  clearcoatGloss: number;
  /** Orbital azimuth angle of the primary key light rig in degrees (0 to 360) */
  lightAngle: number;
  /** ACES Filmic renderer tone-mapping exposure multiplier (0.5 to 2.0) */
  exposure: number;
  /** Vertical camera elevation tilt offset in degrees (-35 to 45) */
  cameraTilt: number;
  /** Toggles continuous smooth turntable orbit rotation around the 3D subject */
  autoTurntable: boolean;
}

export interface StudioState {
  model: MockupModelId;
  vinylColor: VinylColorId;
  backdrop: BackdropPresetId;
  cameraPreset: CameraPresetId;
  artworkPresetId: ArtworkPresetId;
  customArtworkUrl: string | null;
  customArtworkName: string | null;
  metadata: MockupMetadata;
  params: StudioParams;
}

export interface CameraSpherical {
  /** Horizontal azimuth angle in radians */
  azimuth: number;
  /** Polar angle from +Y axis in radians */
  polar: number;
  /** Distance from look-at target in world units */
  distance: number;
  /** Vertical Y offset of the camera target */
  targetY: number;
}

export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

export interface VinylDiscLayoutMetrics {
  /** World-space X center coordinate of the vinyl disc relative to the sleeve center */
  discCenterX: number;
  /** World-space outer radius of the 12-inch vinyl LP */
  discRadius: number;
  /** Inner radius where audio micro-grooves begin outside the center paper label */
  grooveInnerRadius: number;
  /** Outer radius where lead-in grooves begin inside the rim */
  grooveOuterRadius: number;
  /** Center paper label radius */
  labelRadius: number;
  /** Authentic LP spindle hole radius */
  spindleRadius: number;
  /** Fraction of disc diameter protruding outside the right edge of the sleeve (0 to 1) */
  exposedFraction: number;
}

export interface SnapshotRecord {
  id: string;
  timestamp: number;
  thumbnailUrl: string;
  label: string;
  state: Omit<StudioState, 'customArtworkUrl'>;
}

export interface ShareablePresetPayload {
  v: 1;
  model: MockupModelId;
  vinylColor: VinylColorId;
  backdrop: BackdropPresetId;
  cameraPreset: CameraPresetId;
  artworkPresetId: ArtworkPresetId;
  metadata: MockupMetadata;
  params: StudioParams;
}
