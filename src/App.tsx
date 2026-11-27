/*
 * File: src/App.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Root application orchestrating Vinyl Mockup 3D Studio with Swiss editorial top bar,
 *              #preset=... URL hash hydration and sharing, 4K PNG and transparent PNG export,
 *              360-degree turntable looping WebM video recording, persistent Snapshot History,
 *              and real-time synchronized 3D viewport and studio inspector.
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Clock,
  Disc3,
  Download,
  Film,
  Link2,
  Sparkles,
} from 'lucide-react';
import type { CameraPresetId, SnapshotRecord, StudioState } from './types/studio';
import {
  CAMERA_PRESETS,
  DEFAULT_STUDIO_PARAMS,
  DEFAULT_STUDIO_STATE,
  getModelSpec,
} from './engine/presets';
import { decodeStudioPreset, encodeStudioPreset } from './engine/sceneMath';
import type { VinylStudioEngine } from './engine/threeStudio';
import { StudioViewport } from './components/StudioViewport';
import { ControlInspector } from './components/ControlInspector';
import { HistoryDrawer } from './components/HistoryDrawer';

const SNAPSHOT_STORAGE_KEY = 'vinyl_mockup_3d_snapshots_v1';

/**
 * Triggers a clean browser file download for either a DataURL or binary Blob.
 * Author: Nipuna Lakruwan | Date: 2026-11-28
 */
function triggerDownload(href: string, filename: string, revokeAfter = false): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeAfter) {
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  }
}

export const App: React.FC = () => {
  const engineRef = useRef<VinylStudioEngine | null>(null);

  // Hydrate initial state from shareable #preset=... hash if present
  const [state, setState] = useState<StudioState>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#preset=')) {
      const decoded = decodeStudioPreset(hash.slice('#preset='.length));
      if (decoded) {
        return {
          ...DEFAULT_STUDIO_STATE,
          ...decoded,
          metadata: {
            ...DEFAULT_STUDIO_STATE.metadata,
            ...(decoded.metadata ?? {}),
          },
          params: {
            ...DEFAULT_STUDIO_PARAMS,
            ...(decoded.params ?? {}),
          },
        };
      }
    }
    return DEFAULT_STUDIO_STATE;
  });

  const [transparentPngExport, setTransparentPngExport] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotRecord[]>(() => {
    try {
      const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SnapshotRecord[]) : [];
    } catch {
      return [];
    }
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const persistSnapshots = useCallback((next: SnapshotRecord[]) => {
    setSnapshots(next);
    try {
      localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, []);

  const handleUploadArtwork = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast('Please select a PNG, JPG, or WebP image.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setState((prev) => ({
            ...prev,
            customArtworkUrl: reader.result as string,
            customArtworkName: file.name,
          }));
          showToast(`Applied "${file.name}" to 3D mockup`);
        }
      };
      reader.readAsDataURL(file);
    },
    [showToast]
  );

  const handleSelectCameraPreset = useCallback((presetId: CameraPresetId) => {
    const spec = CAMERA_PRESETS.find((c) => c.id === presetId);
    setState((prev) => ({
      ...prev,
      cameraPreset: presetId,
      params: {
        ...prev.params,
        autoTurntable: spec?.enableAutoTurntable ? true : prev.params.autoTurntable,
      },
    }));
  }, []);

  const handleResetParams = useCallback(() => {
    setState((prev) => ({
      ...prev,
      params: { ...DEFAULT_STUDIO_PARAMS },
    }));
    engineRef.current?.resetCameraToPreset();
    showToast('Optical & physics sliders reset to studio defaults');
  }, [showToast]);

  /**
   * Captures a print-grade 4K PNG (3840x2160) with optional transparent alpha channel.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  const handleExport4kPng = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || isExportingPng) return;
    setIsExportingPng(true);

    // Yield one animation frame so button feedback paints cleanly before synchronous 4K draw
    requestAnimationFrame(() => {
      try {
        const useAlpha = transparentPngExport || state.backdrop === 'transparent';
        const dataUrl = engine.captureHighResPng(3840, 2160, useAlpha);
        const slug = (state.metadata.catalogNumber || state.model)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-');
        const filename = `vinyl-studio-${state.model}-${slug}-4k${
          useAlpha ? '-alpha' : ''
        }.png`;
        triggerDownload(dataUrl, filename);
        showToast(useAlpha ? 'Exported 4K Transparent PNG (3840x2160)' : 'Exported 4K Studio PNG (3840x2160)');
      } catch {
        showToast('Could not export 4K PNG in this WebGL context.');
      } finally {
        setIsExportingPng(false);
      }
    });
  }, [isExportingPng, showToast, state.backdrop, state.metadata.catalogNumber, state.model, transparentPngExport]);

  /**
   * Records a smooth 4-second 360-degree turntable looping WebM video directly from WebGL.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  const handleRecordWebM = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || isRecording) return;

    setIsRecording(true);
    setRecordProgress(0);
    try {
      const blob = await engine.recordTurntableWebM(4, 30, (p) => {
        setRecordProgress(p);
      });
      const url = URL.createObjectURL(blob);
      const filename = `vinyl-studio-${state.model}-turntable.webm`;
      triggerDownload(url, filename, true);
      showToast('Turntable 360 looping WebM video downloaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'WebM recording failed in this browser.');
    } finally {
      setIsRecording(false);
      setRecordProgress(0);
    }
  }, [isRecording, showToast, state.model]);

  /**
   * Captures a live thumbnail and stores the current studio configuration in Snapshot History.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  const handleSaveSnapshot = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const thumbnailUrl = engine.captureThumbnail(360, 270);
    const { customArtworkUrl: _ignored, ...rest } = state;
    const modelSpec = getModelSpec(state.model);
    const record: SnapshotRecord = {
      id: `snap_${Date.now()}`,
      timestamp: Date.now(),
      thumbnailUrl,
      label: `${state.metadata.albumTitle || modelSpec.shortName} (${state.metadata.catalogNumber || 'ED'})`,
      state: rest,
    };
    persistSnapshots([record, ...snapshots].slice(0, 18));
    showToast('Saved studio state to Snapshot History');
  }, [persistSnapshots, showToast, snapshots, state]);

  /**
   * Encodes the current studio setup into a #preset=... URL hash and copies it to clipboard.
   * Author: Nipuna Lakruwan | Date: 2026-11-28
   */
  const handleCopyShareLink = useCallback(async () => {
    const token = encodeStudioPreset(state);
    const url = `${window.location.origin}${window.location.pathname}#preset=${token}`;
    window.history.replaceState(null, '', `#preset=${token}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      showToast('Shareable #preset link copied to clipboard');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      showToast('Updated URL hash with shareable #preset link');
    }
  }, [showToast, state]);

  return (
    <div className="studio-backdrop flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      {/* Top Swiss Editorial Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 pb-2 pt-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141418] text-white shadow-sm">
            <Disc3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-base font-semibold tracking-tight text-[#141418]">
                Vinyl Mockup
              </h1>
              <span className="font-editorial text-lg italic leading-none text-[#464659]">
                3D Studio
              </span>
            </div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#6d6d7e]">
              Real-Time WebGL PBR Physical Media Showcase
            </p>
          </div>
        </div>

        {/* Right Action & Export Suite Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Transparent PNG Export Toggle */}
          <button
            type="button"
            onClick={() => setTransparentPngExport((v) => !v)}
            title="Toggle true alpha transparency for 4K PNG exports"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              transparentPngExport || state.backdrop === 'transparent'
                ? 'border-[#141418] bg-[#e4e0f0] text-[#141418]'
                : 'border-black/10 bg-white/85 text-[#494959] hover:bg-white hover:text-[#141418]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Alpha PNG
          </button>

          {/* Snapshot Save */}
          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 py-1.5 text-xs font-medium text-[#22222c] shadow-2xs transition-colors hover:bg-white"
            title="Capture snapshot to History"
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Snapshot</span>
          </button>

          {/* History Drawer Toggle */}
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 py-1.5 text-xs font-medium text-[#22222c] shadow-2xs transition-colors hover:bg-white"
            title="Open Snapshot History"
          >
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono-tech text-[11px]">{snapshots.length}</span>
          </button>

          {/* Copy Shareable Preset Link */}
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 py-1.5 text-xs font-medium text-[#22222c] shadow-2xs transition-colors hover:bg-white"
            title="Copy shareable #preset URL"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{copiedLink ? 'Copied' : 'Share'}</span>
          </button>

          {/* Turntable WebM Video Loop CTA */}
          <button
            type="button"
            onClick={handleRecordWebM}
            disabled={isRecording}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141418] shadow-xs transition-all hover:bg-[#f6f5fa] disabled:opacity-60"
          >
            <Film className="h-3.5 w-3.5" />
            {isRecording ? `Recording ${Math.round(recordProgress * 100)}%` : 'WebM Loop'}
          </button>

          {/* Primary 4K PNG Export Pill CTA */}
          <button
            type="button"
            onClick={handleExport4kPng}
            disabled={isExportingPng}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141418] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#262630] active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {isExportingPng ? 'Rendering 4K...' : 'Export 4K PNG'}
          </button>
        </div>
      </header>

      {/* Main Split Studio Workspace */}
      <main className="flex flex-1 flex-col gap-4 px-4 pb-4 pt-2 sm:px-6 lg:min-h-0 lg:flex-row">
        <StudioViewport
          state={state}
          engineRef={engineRef}
          isRecording={isRecording}
          recordProgress={recordProgress}
          onSelectCameraPreset={handleSelectCameraPreset}
          onDropArtworkFile={handleUploadArtwork}
        />

        <ControlInspector
          state={state}
          onChangeState={setState}
          onUploadFile={handleUploadArtwork}
          onResetParams={handleResetParams}
        />
      </main>

      {/* Snapshot History Slide-Over Drawer */}
      <HistoryDrawer
        open={historyOpen}
        snapshots={snapshots}
        onClose={() => setHistoryOpen(false)}
        onRestore={(snap) => {
          setState({
            ...snap.state,
            customArtworkUrl: null,
          });
          setHistoryOpen(false);
          showToast(`Restored "${snap.label}"`);
        }}
        onDelete={(id) => {
          persistSnapshots(snapshots.filter((item) => item.id !== id));
        }}
        onClearAll={() => {
          persistSnapshots([]);
          showToast('Cleared all saved snapshots');
        }}
      />

      {/* Subtle Floating Toast Feedback Pill */}
      {toastMessage && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
          <div className="font-mono-tech rounded-full border border-white/15 bg-[#141418]/92 px-4 py-2 text-[11px] font-medium text-white shadow-xl backdrop-blur-md">
            {toastMessage}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
