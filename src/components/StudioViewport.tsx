/*
 * File: src/components/StudioViewport.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Interactive WebGL 3D studio stage hosting the Three.js VinylStudioEngine canvas,
 *              backdrop-aware Swiss HUD overlays, drag-and-drop cover artwork dropzone, bottom
 *              quick camera preset dock, and live WebM turntable recording progress pill.
 */

import React, { useEffect, useRef, useState } from 'react';
import { Compass, Move3d, Upload } from 'lucide-react';
import type { CameraPresetId, StudioState } from '../types/studio';
import {
  CAMERA_PRESETS,
  getBackdropSpec,
  getModelSpec,
  getVinylColorSpec,
} from '../engine/presets';
import { VinylStudioEngine } from '../engine/threeStudio';

interface StudioViewportProps {
  state: StudioState;
  engineRef: React.MutableRefObject<VinylStudioEngine | null>;
  isRecording: boolean;
  recordProgress: number;
  onSelectCameraPreset: (presetId: CameraPresetId) => void;
  onDropArtworkFile: (file: File) => void;
}

export const StudioViewport: React.FC<StudioViewportProps> = ({
  state,
  engineRef,
  isRecording,
  recordProgress,
  onSelectCameraPreset,
  onDropArtworkFile,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const backdropSpec = getBackdropSpec(state.backdrop);
  const modelSpec = getModelSpec(state.model);
  const vinylSpec = getVinylColorSpec(state.vinylColor);

  // Mount Three.js engine once onto the canvas ref
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new VinylStudioEngine(canvas, state);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Initial state is applied on creation; subsequent updates flow through the sync effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize React studio state updates into the live Three.js engine
  useEffect(() => {
    engineRef.current?.setState(state);
  }, [engineRef, state]);

  const handleResetView = () => {
    engineRef.current?.resetCameraToPreset();
  };

  const pillSurfaceClass = backdropSpec.isDark
    ? 'border-white/15 bg-[#171722]/75 text-white/90'
    : 'border-black/[0.08] bg-white/82 text-[#141418]';

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onDropArtworkFile(file);
      }}
      className={`relative flex min-h-[460px] flex-1 flex-col overflow-hidden rounded-2xl border border-black/[0.07] shadow-[0_24px_65px_-28px_rgba(20,20,38,0.22)] ${
        backdropSpec.isTransparent ? 'alpha-checkerboard' : ''
      }`}
      style={
        backdropSpec.isTransparent ? undefined : { background: backdropSpec.cssBackground }
      }
    >
      {/* Top-left floating technical telemetry badge */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 backdrop-blur-md shadow-xs ${pillSurfaceClass}`}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-mono-tech text-[11px] font-medium uppercase tracking-wide">
            {modelSpec.shortName}
          </span>
          <span className="opacity-35">/</span>
          <span className="font-mono-tech text-[11px] opacity-80">{vinylSpec.name}</span>
        </div>

        <div
          className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 backdrop-blur-md sm:flex ${pillSurfaceClass}`}
        >
          <Move3d className="h-3.5 w-3.5 opacity-70" />
          <span className="font-mono-tech text-[10px] opacity-80">
            Drag to orbit | Scroll to zoom | Double-click reset
          </span>
        </div>
      </div>

      {/* Top-right live WebM recording banner */}
      {isRecording && (
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2.5 rounded-full border border-rose-500/30 bg-[#141418]/92 px-3.5 py-1.5 text-white shadow-lg backdrop-blur-md">
          <span className="animate-rec-dot h-2.5 w-2.5 rounded-full bg-rose-500" />
          <span className="font-mono-tech text-[11px] font-medium">
            REC TURNTABLE {Math.round(recordProgress * 100)}%
          </span>
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-rose-400 transition-[width] duration-75"
              style={{ width: `${Math.round(recordProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Interactive WebGL 3D Studio Canvas */}
      <canvas
        ref={canvasRef}
        className="h-full w-full flex-1 cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Bottom-center quick camera angle dock */}
      <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex items-center justify-center">
        <div
          className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-full border p-1 shadow-md backdrop-blur-xl ${
            backdropSpec.isDark
              ? 'border-white/15 bg-[#151520]/80'
              : 'border-black/[0.08] bg-white/88'
          }`}
        >
          {CAMERA_PRESETS.map((cam) => {
            const active = state.cameraPreset === cam.id;
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCameraPreset(cam.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? backdropSpec.isDark
                      ? 'bg-white text-[#141418]'
                      : 'bg-[#141418] text-white'
                    : backdropSpec.isDark
                    ? 'text-white/75 hover:bg-white/10 hover:text-white'
                    : 'text-[#444454] hover:bg-[#eceaf2] hover:text-[#141418]'
                }`}
              >
                {cam.shortName}
              </button>
            );
          })}
          <span
            className={`mx-1 h-4 w-px ${backdropSpec.isDark ? 'bg-white/15' : 'bg-black/10'}`}
          />
          <button
            type="button"
            onClick={handleResetView}
            title="Recenter 3D camera to active preset"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              backdropSpec.isDark
                ? 'text-white/75 hover:bg-white/10 hover:text-white'
                : 'text-[#444454] hover:bg-[#eceaf2] hover:text-[#141418]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Recenter
          </button>
        </div>
      </div>

      {/* Drag & drop cover art stage overlay */}
      {dragOver && (
        <div className="pointer-events-none absolute inset-3 z-30 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#141418] bg-white/85 backdrop-blur-md">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#141418] text-white shadow-md">
            <Upload className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#141418]">
            Drop artwork to wrap onto 3D model
          </p>
          <p className="font-mono-tech mt-1 text-xs text-[#646476]">
            Supports PNG, JPG, and WebP
          </p>
        </div>
      )}
    </div>
  );
};
