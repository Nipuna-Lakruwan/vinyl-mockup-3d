/*
 * File: src/engine/engine.test.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Comprehensive Vitest unit test suite verifying 3D studio parameter clamping,
 *              camera preset spherical-to-Cartesian math, 12-inch vinyl LP groove and label
 *              layout geometry, 3-point orbital light rig geometry, preset catalog completeness,
 *              and #preset=... URL serialization/deserialization in pure Node without WebGL.
 */

import { describe, expect, it } from 'vitest';
import {
  ARTWORK_PRESETS,
  BACKDROP_PRESETS,
  CAMERA_PRESETS,
  DEFAULT_STUDIO_STATE,
  MODEL_CATALOG,
  VINYL_COLOR_PRESETS,
} from './presets';
import {
  clamp,
  clampStudioParams,
  computeLightRigPositions,
  computeVinylDiscLayout,
  decodeStudioPreset,
  encodeStudioPreset,
  getCameraPoseForPreset,
  PARAM_BOUNDS,
  sphericalToCartesian,
} from './sceneMath';
import type { StudioState } from '../types/studio';

describe('Vinyl Mockup 3D Studio Engine Math & Presets', () => {
  it('clamps numeric values cleanly and guards against NaN or Infinity', () => {
    expect(clamp(1.5, 0, 1)).toBe(1);
    expect(clamp(-0.4, 0, 1)).toBe(0);
    expect(clamp(0.42, 0, 1)).toBe(0.42);
    expect(clamp(Number.NaN, 0.2, 1)).toBe(0.2);
    expect(clamp(Number.POSITIVE_INFINITY, 0.2, 1)).toBe(0.2);
  });

  it('clamps out-of-range studio optics and physics parameters to safe physical limits', () => {
    const clamped = clampStudioParams({
      discSlide: 5.0,
      spinSpeed: -3.2,
      holoSheen: 2.5,
      clearcoatGloss: -1.0,
      lightAngle: 405,
      exposure: 9.9,
      cameraTilt: -90,
      autoTurntable: true,
    });

    expect(clamped.discSlide).toBe(PARAM_BOUNDS.discSlide.max);
    expect(clamped.spinSpeed).toBe(PARAM_BOUNDS.spinSpeed.min);
    expect(clamped.holoSheen).toBe(PARAM_BOUNDS.holoSheen.max);
    expect(clamped.clearcoatGloss).toBe(PARAM_BOUNDS.clearcoatGloss.min);
    expect(clamped.lightAngle).toBe(45);
    expect(clamped.exposure).toBe(PARAM_BOUNDS.exposure.max);
    expect(clamped.cameraTilt).toBe(PARAM_BOUNDS.cameraTilt.min);
    expect(clamped.autoTurntable).toBe(true);
  });

  it('wraps negative lightAngle degrees cleanly into [0, 360)', () => {
    const wrapped = clampStudioParams({ lightAngle: -30 });
    expect(wrapped.lightAngle).toBe(330);
  });

  it('converts spherical camera coordinates into exact right-handed Cartesian positions', () => {
    // At azimuth = 0 and polar = PI/2, camera sits directly on +Z axis at distance 6
    const front = sphericalToCartesian({
      azimuth: 0,
      polar: Math.PI / 2,
      distance: 6,
      targetY: 0,
    });
    expect(front.x).toBeCloseTo(0, 5);
    expect(front.y).toBeCloseTo(0, 5);
    expect(front.z).toBeCloseTo(6, 5);

    // At azimuth = PI/2 and polar = PI/2, camera sits directly on +X axis
    const side = sphericalToCartesian({
      azimuth: Math.PI / 2,
      polar: Math.PI / 2,
      distance: 5,
      targetY: 0.25,
    });
    expect(side.x).toBeCloseTo(5, 5);
    expect(side.y).toBeCloseTo(0.25, 5);
    expect(side.z).toBeCloseTo(0, 5);
  });

  it('applies cameraTilt offsets to all 5 camera presets within safe polar limits', () => {
    for (const preset of CAMERA_PRESETS) {
      const neutral = getCameraPoseForPreset(preset.id, 0);
      const elevated = getCameraPoseForPreset(preset.id, 20);
      const lowered = getCameraPoseForPreset(preset.id, -20);

      // Positive tilt elevates camera above subject, decreasing polar angle from +Y
      expect(elevated.polar).toBeLessThan(neutral.polar);
      expect(lowered.polar).toBeGreaterThanOrEqual(neutral.polar);
      expect(elevated.polar).toBeGreaterThanOrEqual(0.28);
      expect(lowered.polar).toBeLessThanOrEqual(2.15);
    }
  });

  it('computes authentic 12-inch Vinyl LP groove, label, spindle, and slide-out geometry', () => {
    const sleeveSize = 3.14;
    const tucked = computeVinylDiscLayout(0, sleeveSize);
    const halfOut = computeVinylDiscLayout(0.5, sleeveSize);
    const fullOut = computeVinylDiscLayout(1, sleeveSize);

    // Real 12-inch LP ratios: label is 1/3 of disc radius; spindle is ~2.41% of disc radius
    expect(tucked.labelRadius / tucked.discRadius).toBeCloseTo(1 / 3, 4);
    expect(tucked.spindleRadius).toBeLessThan(tucked.labelRadius);
    expect(tucked.grooveInnerRadius).toBeGreaterThan(tucked.labelRadius);
    expect(tucked.grooveOuterRadius).toBeLessThan(tucked.discRadius);

    // Sliding out monotonically increases discCenterX and exposed fraction
    expect(halfOut.discCenterX).toBeGreaterThan(tucked.discCenterX);
    expect(fullOut.discCenterX).toBeGreaterThan(halfOut.discCenterX);
    expect(fullOut.exposedFraction).toBeGreaterThan(halfOut.exposedFraction);
    expect(tucked.exposedFraction).toBeLessThan(0.05);
    expect(fullOut.exposedFraction).toBeGreaterThan(0.55);
  });

  it('computes equidistant 3-point orbital studio lighting rig coordinates', () => {
    const rig0 = computeLightRigPositions(0, 8);
    const rig90 = computeLightRigPositions(90, 8);

    expect(rig0.key.x).toBeCloseTo(8, 4);
    expect(rig0.key.z).toBeCloseTo(0, 4);

    expect(rig90.key.x).toBeCloseTo(0, 4);
    expect(rig90.key.z).toBeCloseTo(8, 4);

    // Key, fill, and rim lights remain well separated around the subject
    const keyFillDist = Math.hypot(rig0.key.x - rig0.fill.x, rig0.key.z - rig0.fill.z);
    const keyRimDist = Math.hypot(rig0.key.x - rig0.rim.x, rig0.key.z - rig0.rim.z);
    expect(keyFillDist).toBeGreaterThan(10);
    expect(keyRimDist).toBeGreaterThan(10);
  });

  it('round-trips full StudioState cleanly via URL-safe #preset encoding and decoding', () => {
    const customState: StudioState = {
      model: 'holo-card',
      vinylColor: 'gold-foil',
      backdrop: 'neon-rim',
      cameraPreset: 'dramatic-low',
      artworkPresetId: 'cosmic-hologram',
      customArtworkUrl: 'data:image/png;base64,IGNORED_IN_URL',
      customArtworkName: 'custom.png',
      metadata: {
        artistName: 'NOVA PRISM',
        albumTitle: 'CHROMATIC DRIFT',
        catalogNumber: 'NV-909',
        spineLabel: 'FIRST PRINT EDITION',
      },
      params: {
        discSlide: 0.85,
        spinSpeed: 1.4,
        holoSheen: 0.92,
        clearcoatGloss: 0.96,
        lightAngle: 128,
        exposure: 1.32,
        cameraTilt: 14,
        autoTurntable: true,
      },
    };

    const token = encodeStudioPreset(customState);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);

    const decoded = decodeStudioPreset(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.model).toBe('holo-card');
    expect(decoded?.vinylColor).toBe('gold-foil');
    expect(decoded?.backdrop).toBe('neon-rim');
    expect(decoded?.cameraPreset).toBe('dramatic-low');
    expect(decoded?.artworkPresetId).toBe('cosmic-hologram');
    expect(decoded?.customArtworkUrl).toBeNull();
    expect(decoded?.metadata).toEqual(customState.metadata);
    expect(decoded?.params).toEqual(customState.params);
  });

  it('rejects malformed or tampered #preset tokens safely without throwing', () => {
    expect(decodeStudioPreset('')).toBeNull();
    expect(decodeStudioPreset('!!!not-valid-base64!!!')).toBeNull();
    expect(decodeStudioPreset('e30')).toBeNull(); // "{}" missing v: 1
    expect(decodeStudioPreset('a'.repeat(5000))).toBeNull(); // exceeds safe length
  });

  it('exposes complete curated catalogs for models, artworks, vinyl finishes, backdrops, and cameras', () => {
    expect(MODEL_CATALOG).toHaveLength(4);
    expect(ARTWORK_PRESETS).toHaveLength(8);
    expect(VINYL_COLOR_PRESETS).toHaveLength(7);
    expect(BACKDROP_PRESETS).toHaveLength(6);
    expect(CAMERA_PRESETS).toHaveLength(5);
    expect(DEFAULT_STUDIO_STATE.model).toBe('vinyl-lp');
  });
});
