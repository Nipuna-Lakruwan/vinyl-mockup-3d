/*
 * File: src/engine/sceneMath.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Pure deterministic math, geometry, lighting rig, camera spherical coordinate,
 *              and URL hash preset serialization utilities for Vinyl Mockup 3D Studio.
 *              Designed with zero DOM or WebGL dependencies so every routine is unit-tested in Node.
 */

import type {
  ArtworkPresetId,
  BackdropPresetId,
  CameraPresetId,
  CameraSpherical,
  MockupModelId,
  ShareablePresetPayload,
  StudioParams,
  StudioState,
  Vector3Like,
  VinylColorId,
  VinylDiscLayoutMetrics,
} from '../types/studio';
import {
  ARTWORK_PRESETS,
  BACKDROP_PRESETS,
  CAMERA_PRESETS,
  DEFAULT_STUDIO_PARAMS,
  DEFAULT_STUDIO_STATE,
  getCameraPresetSpec,
  MODEL_CATALOG,
  VINYL_COLOR_PRESETS,
} from './presets';

export const PARAM_BOUNDS = {
  discSlide: { min: 0, max: 1 },
  spinSpeed: { min: 0, max: 2.5 },
  holoSheen: { min: 0, max: 1 },
  clearcoatGloss: { min: 0, max: 1 },
  lightAngle: { min: 0, max: 360 },
  exposure: { min: 0.5, max: 2.0 },
  cameraTilt: { min: -35, max: 45 },
} as const;

/**
 * Clamps a numeric value to an inclusive [min, max] range and guards against NaN/Infinity.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Normalizes and clamps every studio optical and physics slider parameter to valid bounds.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function clampStudioParams(partial: Partial<StudioParams>): StudioParams {
  const merged: StudioParams = {
    ...DEFAULT_STUDIO_PARAMS,
    ...partial,
  };

  const normalizedAngle = Number.isFinite(merged.lightAngle)
    ? ((merged.lightAngle % 360) + 360) % 360
    : DEFAULT_STUDIO_PARAMS.lightAngle;

  return {
    discSlide: clamp(merged.discSlide, PARAM_BOUNDS.discSlide.min, PARAM_BOUNDS.discSlide.max),
    spinSpeed: clamp(merged.spinSpeed, PARAM_BOUNDS.spinSpeed.min, PARAM_BOUNDS.spinSpeed.max),
    holoSheen: clamp(merged.holoSheen, PARAM_BOUNDS.holoSheen.min, PARAM_BOUNDS.holoSheen.max),
    clearcoatGloss: clamp(
      merged.clearcoatGloss,
      PARAM_BOUNDS.clearcoatGloss.min,
      PARAM_BOUNDS.clearcoatGloss.max
    ),
    lightAngle: normalizedAngle,
    exposure: clamp(merged.exposure, PARAM_BOUNDS.exposure.min, PARAM_BOUNDS.exposure.max),
    cameraTilt: clamp(
      merged.cameraTilt,
      PARAM_BOUNDS.cameraTilt.min,
      PARAM_BOUNDS.cameraTilt.max
    ),
    autoTurntable: Boolean(merged.autoTurntable),
  };
}

/**
 * Converts spherical studio camera coordinates into 3D right-handed Cartesian position.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function sphericalToCartesian(spherical: CameraSpherical): Vector3Like {
  const safePolar = clamp(spherical.polar, 0.2, Math.PI - 0.15);
  const safeDistance = clamp(spherical.distance, 2.8, 16.0);
  const sinPolar = Math.sin(safePolar);

  return {
    x: safeDistance * sinPolar * Math.sin(spherical.azimuth),
    y: spherical.targetY + safeDistance * Math.cos(safePolar),
    z: safeDistance * sinPolar * Math.cos(spherical.azimuth),
  };
}

/**
 * Computes the effective camera spherical pose for a preset after applying the user's tilt slider.
 * Positive cameraTilt elevates the camera higher above the subject (smaller polar angle).
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function getCameraPoseForPreset(
  presetId: CameraPresetId,
  cameraTiltDeg: number
): CameraSpherical {
  const spec = getCameraPresetSpec(presetId);
  const clampedTilt = clamp(
    cameraTiltDeg,
    PARAM_BOUNDS.cameraTilt.min,
    PARAM_BOUNDS.cameraTilt.max
  );
  const tiltRad = (clampedTilt * Math.PI) / 180;
  return {
    ...spec.spherical,
    polar: clamp(spec.spherical.polar - tiltRad, 0.28, 2.15),
  };
}

/**
 * Computes authentic 12-inch Vinyl LP disc and sleeve spatial proportions.
 * Real 12-inch LP specs: 300mm disc diameter, 100mm label diameter, 7.24mm spindle hole,
 * housed inside a ~314mm cardboard gatefold sleeve.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function computeVinylDiscLayout(
  discSlide: number,
  sleeveSize = 3.14
): VinylDiscLayoutMetrics {
  const clampedSlide = clamp(discSlide, 0, 1);
  const discRadius = sleeveSize * (150 / 314);
  const labelRadius = discRadius * (50 / 150);
  const spindleRadius = discRadius * (3.62 / 150);
  const grooveInnerRadius = labelRadius * 1.14;
  const grooveOuterRadius = discRadius * 0.965;

  // At discSlide = 0 the disc rests inside the sleeve centered at X = 0.02;
  // At discSlide = 1 it slides out cleanly to X = sleeveSize * 0.62 so the full label and grooves show.
  const minCenterX = 0.02;
  const maxCenterX = sleeveSize * 0.62;
  const discCenterX = minCenterX + (maxCenterX - minCenterX) * clampedSlide;

  const sleeveRightEdge = sleeveSize / 2;
  const discRightEdge = discCenterX + discRadius;
  const exposedWidth = Math.max(0, discRightEdge - sleeveRightEdge);
  const exposedFraction = clamp(exposedWidth / (discRadius * 2), 0, 1);

  return {
    discCenterX,
    discRadius,
    grooveInnerRadius,
    grooveOuterRadius,
    labelRadius,
    spindleRadius,
    exposedFraction,
  };
}

/**
 * Computes orbital 3-point studio lighting positions (key, fill, rim) from lightAngleDeg.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function computeLightRigPositions(
  lightAngleDeg: number,
  radius = 7.5
): { key: Vector3Like; fill: Vector3Like; rim: Vector3Like } {
  const rad = ((((lightAngleDeg % 360) + 360) % 360) * Math.PI) / 180;
  const fillRad = rad + (Math.PI * 2) / 3;
  const rimRad = rad + (Math.PI * 4) / 3;

  return {
    key: {
      x: Math.cos(rad) * radius,
      y: 5.4,
      z: Math.sin(rad) * radius,
    },
    fill: {
      x: Math.cos(fillRad) * (radius * 0.92),
      y: 2.2,
      z: Math.sin(fillRad) * (radius * 0.92),
    },
    rim: {
      x: Math.cos(rimRad) * (radius * 0.88),
      y: 3.8,
      z: Math.sin(rimRad) * (radius * 0.88),
    },
  };
}

/**
 * Encodes a UTF-8 string into URL-safe Base64 without relying on browser-only globals.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * Decodes a URL-safe Base64 string back to UTF-8 text in both browser and Node runtimes.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function fromBase64Url(encoded: string): string {
  const padded = encoded
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(encoded.length / 4) * 4, '=');

  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

const VALID_MODELS = new Set<MockupModelId>(MODEL_CATALOG.map((m) => m.id));
const VALID_COLORS = new Set<VinylColorId>(VINYL_COLOR_PRESETS.map((c) => c.id));
const VALID_BACKDROPS = new Set<BackdropPresetId>(BACKDROP_PRESETS.map((b) => b.id));
const VALID_CAMERAS = new Set<CameraPresetId>(CAMERA_PRESETS.map((c) => c.id));
const VALID_ARTWORKS = new Set<ArtworkPresetId>(ARTWORK_PRESETS.map((a) => a.id));

/**
 * Serializes the shareable subset of StudioState into a compact URL-safe token for #preset=... links.
 * Custom binary image uploads are excluded to keep URLs lightweight and shareable.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function encodeStudioPreset(state: StudioState): string {
  const payload: ShareablePresetPayload = {
    v: 1,
    model: state.model,
    vinylColor: state.vinylColor,
    backdrop: state.backdrop,
    cameraPreset: state.cameraPreset,
    artworkPresetId: state.artworkPresetId,
    metadata: {
      artistName: state.metadata.artistName.slice(0, 64),
      albumTitle: state.metadata.albumTitle.slice(0, 64),
      catalogNumber: state.metadata.catalogNumber.slice(0, 32),
      spineLabel: state.metadata.spineLabel.slice(0, 64),
    },
    params: clampStudioParams(state.params),
  };

  return toBase64Url(JSON.stringify(payload));
}

/**
 * Decodes and strictly validates a #preset=... URL token back into a partial StudioState.
 * Returns null if the token is malformed, unsupported, or fails schema validation.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
export function decodeStudioPreset(token: string): Partial<StudioState> | null {
  if (!token || token.length > 4096) return null;
  try {
    const raw = fromBase64Url(token.trim());
    const parsed = JSON.parse(raw) as Partial<ShareablePresetPayload>;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) {
      return null;
    }

    const model =
      parsed.model && VALID_MODELS.has(parsed.model)
        ? parsed.model
        : DEFAULT_STUDIO_STATE.model;
    const vinylColor =
      parsed.vinylColor && VALID_COLORS.has(parsed.vinylColor)
        ? parsed.vinylColor
        : DEFAULT_STUDIO_STATE.vinylColor;
    const backdrop =
      parsed.backdrop && VALID_BACKDROPS.has(parsed.backdrop)
        ? parsed.backdrop
        : DEFAULT_STUDIO_STATE.backdrop;
    const cameraPreset =
      parsed.cameraPreset && VALID_CAMERAS.has(parsed.cameraPreset)
        ? parsed.cameraPreset
        : DEFAULT_STUDIO_STATE.cameraPreset;
    const artworkPresetId =
      parsed.artworkPresetId && VALID_ARTWORKS.has(parsed.artworkPresetId)
        ? parsed.artworkPresetId
        : DEFAULT_STUDIO_STATE.artworkPresetId;

    const metaIn = parsed.metadata ?? DEFAULT_STUDIO_STATE.metadata;
    const metadata = {
      artistName:
        typeof metaIn.artistName === 'string'
          ? metaIn.artistName.slice(0, 64)
          : DEFAULT_STUDIO_STATE.metadata.artistName,
      albumTitle:
        typeof metaIn.albumTitle === 'string'
          ? metaIn.albumTitle.slice(0, 64)
          : DEFAULT_STUDIO_STATE.metadata.albumTitle,
      catalogNumber:
        typeof metaIn.catalogNumber === 'string'
          ? metaIn.catalogNumber.slice(0, 32)
          : DEFAULT_STUDIO_STATE.metadata.catalogNumber,
      spineLabel:
        typeof metaIn.spineLabel === 'string'
          ? metaIn.spineLabel.slice(0, 64)
          : DEFAULT_STUDIO_STATE.metadata.spineLabel,
    };

    const params = clampStudioParams(parsed.params ?? {});

    return {
      model,
      vinylColor,
      backdrop,
      cameraPreset,
      artworkPresetId,
      customArtworkUrl: null,
      customArtworkName: null,
      metadata,
      params,
    };
  } catch {
    return null;
  }
}
