/*
 * File: src/components/ControlInspector.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Floating Swiss editorial studio control sidebar exposing all 4 procedural 3D
 *              models, 7 vinyl/material color finishes, drag-and-drop artwork uploader, 8 built-in
 *              procedural covers, live dynamic typography inputs, tactile optical/physics sliders,
 *              6 studio backdrop presets, and 5 camera angle presets.
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  Box,
  Camera,
  ChevronDown,
  Disc3,
  ImagePlus,
  Layers,
  RotateCw,
  Sliders,
  Sparkles,
  Sun,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type {
  ArtworkPresetId,
  BackdropPresetId,
  CameraPresetId,
  MockupMetadata,
  MockupModelId,
  StudioParams,
  StudioState,
  VinylColorId,
} from '../types/studio';
import {
  ARTWORK_PRESETS,
  BACKDROP_PRESETS,
  CAMERA_PRESETS,
  DEFAULT_STUDIO_PARAMS,
  getModelSpec,
  MODEL_CATALOG,
  VINYL_COLOR_PRESETS,
} from '../engine/presets';
import { getArtworkPresetThumbnail } from '../engine/proceduralArtwork';
import { TactileSlider } from './TactileSlider';

interface ControlInspectorProps {
  state: StudioState;
  onChangeState: React.Dispatch<React.SetStateAction<StudioState>>;
  onUploadFile: (file: File) => void;
  onResetParams: () => void;
}

export const ControlInspector: React.FC<ControlInspectorProps> = ({
  state,
  onChangeState,
  onUploadFile,
  onResetParams,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [openSections, setOpenSections] = useState({
    model: true,
    artwork: true,
    typography: false,
    optics: true,
    studio: true,
  });

  const activeModelSpec = getModelSpec(state.model);

  // Pre-generate crisp CORS-free thumbnails for all 8 procedural cover presets
  const artworkThumbnails = useMemo(() => {
    const map = {} as Record<ArtworkPresetId, string>;
    for (const art of ARTWORK_PRESETS) {
      map[art.id] = getArtworkPresetThumbnail(art.id, 180);
    }
    return map;
  }, []);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateParam = <K extends keyof StudioParams>(key: K, value: StudioParams[K]) => {
    onChangeState((prev) => ({
      ...prev,
      params: {
        ...prev.params,
        [key]: value,
      },
    }));
  };

  const updateMetadata = <K extends keyof MockupMetadata>(key: K, value: string) => {
    onChangeState((prev) => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        [key]: value,
      },
    }));
  };

  const handleSelectModel = (model: MockupModelId) => {
    onChangeState((prev) => ({ ...prev, model }));
  };

  const handleSelectVinylColor = (vinylColor: VinylColorId) => {
    onChangeState((prev) => ({ ...prev, vinylColor }));
  };

  const handleSelectArtworkPreset = (presetId: ArtworkPresetId) => {
    const spec = ARTWORK_PRESETS.find((item) => item.id === presetId);
    onChangeState((prev) => ({
      ...prev,
      artworkPresetId: presetId,
      customArtworkUrl: null,
      customArtworkName: null,
      vinylColor: spec ? spec.recommendedVinyl : prev.vinylColor,
      metadata: spec ? { ...spec.defaultMetadata } : prev.metadata,
    }));
  };

  const handleSelectBackdrop = (backdrop: BackdropPresetId) => {
    onChangeState((prev) => ({ ...prev, backdrop }));
  };

  const handleSelectCamera = (cameraPreset: CameraPresetId) => {
    const spec = CAMERA_PRESETS.find((c) => c.id === cameraPreset);
    onChangeState((prev) => ({
      ...prev,
      cameraPreset,
      params: {
        ...prev.params,
        autoTurntable: spec?.enableAutoTurntable ? true : prev.params.autoTurntable,
      },
    }));
  };

  const renderModelIcon = (id: MockupModelId) => {
    switch (id) {
      case 'vinyl-lp':
        return <Disc3 className="h-4 w-4" />;
      case 'cassette':
        return <Layers className="h-4 w-4" />;
      case 'holo-card':
        return <Sparkles className="h-4 w-4" />;
      case 'product-box':
        return <Box className="h-4 w-4" />;
    }
  };

  return (
    <aside className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-black/[0.07] bg-white/92 shadow-[0_20px_55px_-24px_rgba(20,20,38,0.22)] backdrop-blur-xl lg:w-[378px] xl:w-[396px]">
      {/* Inspector Header */}
      <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3.5">
        <div>
          <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.14em] text-[#707082]">
            Studio Inspector
          </p>
          <p className="text-xs font-semibold text-[#141418]">{activeModelSpec.name}</p>
        </div>
        <button
          type="button"
          onClick={onResetParams}
          className="font-mono-tech rounded-full border border-black/10 bg-[#f6f5fa] px-2.5 py-1 text-[10px] font-medium text-[#464655] transition-colors hover:bg-[#eceaf2] hover:text-[#141418]"
        >
          Reset Optics
        </button>
      </div>

      {/* Scrollable Accordion Controls */}
      <div className="thin-scrollbar flex-1 divide-y divide-black/[0.06] overflow-y-auto px-4 pb-6">
        {/* SECTION 1: Physical 3D Model & Vinyl Finish */}
        <section className="py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('model')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold tracking-tight text-[#141418]">
              <Disc3 className="h-3.5 w-3.5 text-[#5b5b6c]" />
              3D Physical Model & Finish
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#6d6d7e] transition-transform ${
                openSections.model ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.model && (
            <div className="mt-3 space-y-3.5">
              {/* 4 Model Selector Grid */}
              <div className="grid grid-cols-2 gap-2">
                {MODEL_CATALOG.map((model) => {
                  const active = state.model === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => handleSelectModel(model.id)}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                        active
                          ? 'border-[#141418] bg-[#141418] text-white shadow-sm'
                          : 'border-black/[0.07] bg-[#f7f6fb] text-[#1c1c24] hover:border-black/20 hover:bg-[#efedf6]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        {renderModelIcon(model.id)}
                        <span
                          className={`font-mono-tech text-[9px] uppercase tracking-wider ${
                            active ? 'text-white/70' : 'text-[#767687]'
                          }`}
                        >
                          3D PBR
                        </span>
                      </div>
                      <span className="mt-2 text-xs font-semibold">{model.shortName}</span>
                      <span
                        className={`mt-0.5 line-clamp-1 text-[10px] ${
                          active ? 'text-white/70' : 'text-[#6c6c7d]'
                        }`}
                      >
                        {model.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 7 Vinyl / Material Finish Swatches */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#4a4a59]">
                    Disc / Shell Material
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#6d6d7f]">
                    {VINYL_COLOR_PRESETS.find((v) => v.id === state.vinylColor)?.name}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {VINYL_COLOR_PRESETS.map((preset) => {
                    const selected = state.vinylColor === preset.id;
                    const bgStyle = preset.swatchSecondaryHex
                      ? `linear-gradient(135deg, ${preset.swatchHex} 0%, ${preset.swatchSecondaryHex} 100%)`
                      : preset.swatchHex;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.name}
                        onClick={() => handleSelectVinylColor(preset.id)}
                        className={`group relative flex aspect-square items-center justify-center rounded-full border transition-transform ${
                          selected
                            ? 'scale-105 border-[#141418] ring-2 ring-[#141418]/25'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ background: bgStyle }}
                      >
                        <span className="h-2.5 w-2.5 rounded-full bg-white/85 shadow-xs" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: Cover Artwork Upload & 8 Procedural Presets */}
        <section className="py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('artwork')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold tracking-tight text-[#141418]">
              <ImagePlus className="h-3.5 w-3.5 text-[#5b5b6c]" />
              Cover Artwork
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#6d6d7e] transition-transform ${
                openSections.artwork ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.artwork && (
            <div className="mt-3 space-y-3">
              {/* Drag & Drop Custom Upload Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) onUploadFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 transition-colors ${
                  dragActive
                    ? 'border-[#141418] bg-[#e9e6f3]'
                    : 'border-black/15 bg-[#f7f6fb] hover:border-black/30 hover:bg-[#efedf6]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#141418] shadow-xs">
                    <Upload className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[#141418]">
                      {state.customArtworkName ?? 'Drop custom cover artwork'}
                    </p>
                    <p className="font-mono-tech text-[10px] text-[#6d6d7e]">
                      PNG, JPG, WebP (Auto Square Crop)
                    </p>
                  </div>
                </div>
                {state.customArtworkUrl && (
                  <button
                    type="button"
                    title="Clear custom artwork"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeState((prev) => ({
                        ...prev,
                        customArtworkUrl: null,
                        customArtworkName: null,
                      }));
                    }}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/10 text-[#141418] hover:bg-black/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadFile(file);
                    e.target.value = '';
                  }}
                />
              </div>

              {/* 8 Built-in CORS-Free Procedural Artworks */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#4a4a59]">
                    Curated Procedural Covers
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#707082]">8 PRESETS</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {ARTWORK_PRESETS.map((art) => {
                    const active = !state.customArtworkUrl && state.artworkPresetId === art.id;
                    return (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => handleSelectArtworkPreset(art.id)}
                        className={`group relative overflow-hidden rounded-lg border text-left transition-all ${
                          active
                            ? 'border-[#141418] ring-2 ring-[#141418]/25'
                            : 'border-black/10 hover:border-black/30'
                        }`}
                        title={`${art.name} (${art.genre})`}
                      >
                        <img
                          src={artworkThumbnails[art.id]}
                          alt={art.name}
                          className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-1.5 pb-1 pt-3">
                          <p className="truncate text-[9px] font-medium text-white">
                            {art.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 3: Dynamic Label & Spine Typography */}
        <section className="py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('typography')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold tracking-tight text-[#141418]">
              <Type className="h-3.5 w-3.5 text-[#5b5b6c]" />
              Label, Card & Spine Print
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#6d6d7e] transition-transform ${
                openSections.typography ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.typography && (
            <div className="mt-3 grid grid-cols-1 gap-2.5">
              <label className="block">
                <span className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-[#666677]">
                  Artist / Brand Name
                </span>
                <input
                  type="text"
                  value={state.metadata.artistName}
                  onChange={(e) => updateMetadata('artistName', e.target.value)}
                  maxLength={48}
                  className="w-full rounded-lg border border-black/10 bg-[#f7f6fb] px-3 py-1.5 text-xs font-medium text-[#141418] outline-none transition-colors focus:border-[#141418] focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-[#666677]">
                  Album / Card Title
                </span>
                <input
                  type="text"
                  value={state.metadata.albumTitle}
                  onChange={(e) => updateMetadata('albumTitle', e.target.value)}
                  maxLength={48}
                  className="w-full rounded-lg border border-black/10 bg-[#f7f6fb] px-3 py-1.5 text-xs font-medium text-[#141418] outline-none transition-colors focus:border-[#141418] focus:bg-white"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-[#666677]">
                    Edition / Cat #
                  </span>
                  <input
                    type="text"
                    value={state.metadata.catalogNumber}
                    onChange={(e) => updateMetadata('catalogNumber', e.target.value)}
                    maxLength={24}
                    className="font-mono-tech w-full rounded-lg border border-black/10 bg-[#f7f6fb] px-2.5 py-1.5 text-xs text-[#141418] outline-none transition-colors focus:border-[#141418] focus:bg-white"
                  />
                </label>

                <label className="block">
                  <span className="font-mono-tech mb-1 block text-[10px] uppercase tracking-wider text-[#666677]">
                    Spine Label
                  </span>
                  <input
                    type="text"
                    value={state.metadata.spineLabel}
                    onChange={(e) => updateMetadata('spineLabel', e.target.value)}
                    maxLength={48}
                    className="w-full rounded-lg border border-black/10 bg-[#f7f6fb] px-2.5 py-1.5 text-xs text-[#141418] outline-none transition-colors focus:border-[#141418] focus:bg-white"
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 4: Tactile Physics & Optics Sliders */}
        <section className="py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('optics')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold tracking-tight text-[#141418]">
              <Sliders className="h-3.5 w-3.5 text-[#5b5b6c]" />
              Physics & Optics
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#6d6d7e] transition-transform ${
                openSections.optics ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.optics && (
            <div className="mt-3 space-y-2">
              <TactileSlider
                label={activeModelSpec.slideLabel}
                value={state.params.discSlide}
                defaultValue={DEFAULT_STUDIO_PARAMS.discSlide}
                min={0}
                max={1}
                step={0.01}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => updateParam('discSlide', v)}
              />
              <TactileSlider
                label={activeModelSpec.spinLabel}
                value={state.params.spinSpeed}
                defaultValue={DEFAULT_STUDIO_PARAMS.spinSpeed}
                min={0}
                max={2.5}
                step={0.05}
                formatValue={(v) => `${v.toFixed(2)}x`}
                onChange={(v) => updateParam('spinSpeed', v)}
              />
              <TactileSlider
                label="Holographic Sheen"
                value={state.params.holoSheen}
                defaultValue={DEFAULT_STUDIO_PARAMS.holoSheen}
                min={0}
                max={1}
                step={0.01}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => updateParam('holoSheen', v)}
              />
              <TactileSlider
                label="Clearcoat Gloss"
                value={state.params.clearcoatGloss}
                defaultValue={DEFAULT_STUDIO_PARAMS.clearcoatGloss}
                min={0}
                max={1}
                step={0.01}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => updateParam('clearcoatGloss', v)}
              />
              <TactileSlider
                label="Light Angle"
                value={state.params.lightAngle}
                defaultValue={DEFAULT_STUDIO_PARAMS.lightAngle}
                min={0}
                max={360}
                step={1}
                formatValue={(v) => `${Math.round(v)} deg`}
                onChange={(v) => updateParam('lightAngle', v)}
              />
              <TactileSlider
                label="Exposure"
                value={state.params.exposure}
                defaultValue={DEFAULT_STUDIO_PARAMS.exposure}
                min={0.5}
                max={2.0}
                step={0.02}
                formatValue={(v) => `${v.toFixed(2)} EV`}
                onChange={(v) => updateParam('exposure', v)}
              />
              <TactileSlider
                label="Camera Tilt"
                value={state.params.cameraTilt}
                defaultValue={DEFAULT_STUDIO_PARAMS.cameraTilt}
                min={-35}
                max={45}
                step={1}
                formatValue={(v) => `${v > 0 ? '+' : ''}${Math.round(v)} deg`}
                onChange={(v) => updateParam('cameraTilt', v)}
              />

              {/* Auto-Turntable Toggle Pill */}
              <button
                type="button"
                onClick={() => updateParam('autoTurntable', !state.params.autoTurntable)}
                className={`mt-1 flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  state.params.autoTurntable
                    ? 'border-[#141418] bg-[#141418] text-white'
                    : 'border-black/[0.08] bg-[#f7f6fb] text-[#1c1c24] hover:bg-[#eceaf2]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <RotateCw
                    className={`h-3.5 w-3.5 ${state.params.autoTurntable ? 'animate-spin' : ''}`}
                  />
                  Auto-Turntable Orbit
                </span>
                <span className="font-mono-tech text-[10px] uppercase">
                  {state.params.autoTurntable ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          )}
        </section>

        {/* SECTION 5: Studio Backdrops & Camera Angles */}
        <section className="py-3.5">
          <button
            type="button"
            onClick={() => toggleSection('studio')}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold tracking-tight text-[#141418]">
              <Sun className="h-3.5 w-3.5 text-[#5b5b6c]" />
              Backdrop & Camera Presets
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#6d6d7e] transition-transform ${
                openSections.studio ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openSections.studio && (
            <div className="mt-3 space-y-3.5">
              {/* 6 Backdrop & Lighting Presets */}
              <div>
                <p className="mb-2 text-[11px] font-medium text-[#4a4a59]">
                  Studio Backdrop & Lighting
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {BACKDROP_PRESETS.map((bg) => {
                    const active = state.backdrop === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => handleSelectBackdrop(bg.id)}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium transition-all ${
                          active
                            ? 'border-[#141418] bg-[#141418] text-white'
                            : 'border-black/[0.08] bg-[#f7f6fb] text-[#1c1c24] hover:border-black/20 hover:bg-[#efedf6]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                          style={{ background: bg.swatchCss }}
                        />
                        <span className="truncate">{bg.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5 Camera Angle Presets */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#4a4a59]">
                  <Camera className="h-3 w-3" />
                  Camera Angle Presets
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CAMERA_PRESETS.map((cam) => {
                    const active = state.cameraPreset === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => handleSelectCamera(cam.id)}
                        className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[#141418] bg-[#141418] text-white'
                            : 'border-black/10 bg-[#f7f6fb] text-[#282832] hover:border-black/25 hover:bg-[#eceaf2]'
                        }`}
                      >
                        {cam.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
