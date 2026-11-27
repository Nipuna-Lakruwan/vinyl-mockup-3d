/*
 * File: src/components/HistoryDrawer.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Slide-over Snapshot History drawer allowing users to inspect, restore, or delete
 *              saved 3D studio configurations with live rendered thumbnail previews.
 */

import React from 'react';
import { Clock, RotateCcw, Trash2, X } from 'lucide-react';
import type { SnapshotRecord } from '../types/studio';
import { getModelSpec } from '../engine/presets';

interface HistoryDrawerProps {
  open: boolean;
  snapshots: SnapshotRecord[];
  onClose: () => void;
  onRestore: (snapshot: SnapshotRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  open,
  snapshots,
  onClose,
  onRestore,
  onDelete,
  onClearAll,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/20 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-sm flex-col border-l border-black/[0.08] bg-white/95 shadow-2xl backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eceaf2] text-[#141418]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141418]">Snapshot History</h2>
              <p className="font-mono-tech text-[11px] text-[#6b6b7b]">
                {snapshots.length} SAVED {snapshots.length === 1 ? 'STATE' : 'STATES'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#5c5c6c] transition-colors hover:bg-[#eceaf2] hover:text-[#141418]"
            aria-label="Close Snapshot History"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Snapshot cards */}
        <div className="thin-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
          {snapshots.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#f7f6fb] px-6 py-12 text-center">
              <Clock className="mb-3 h-7 w-7 text-[#8e8ea0]" />
              <p className="text-xs font-medium text-[#2c2c36]">No snapshots captured yet</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6b6b7b]">
                Click Save Snapshot in the top bar to store your current 3D model, lighting, vinyl finish, and camera setup.
              </p>
            </div>
          ) : (
            snapshots.map((snap) => {
              const modelSpec = getModelSpec(snap.state.model);
              const dateLabel = new Date(snap.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });

              return (
                <div
                  key={snap.id}
                  className="group overflow-hidden rounded-xl border border-black/[0.07] bg-white shadow-xs transition-all hover:border-black/20 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#eceaf2]">
                    <img
                      src={snap.thumbnailUrl}
                      alt={snap.label}
                      className="h-full w-full object-cover"
                    />
                    <span className="font-mono-tech absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-[#141418] backdrop-blur-md">
                      {modelSpec.shortName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#141418]">{snap.label}</p>
                      <p className="font-mono-tech text-[10px] text-[#737384]">{dateLabel}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onRestore(snap)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#141418] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#2a2a34]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(snap.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#7a7a8a] transition-colors hover:bg-red-50 hover:text-red-600"
                        title="Delete snapshot"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {snapshots.length > 0 && (
          <div className="border-t border-black/[0.06] px-4 py-3">
            <button
              type="button"
              onClick={onClearAll}
              className="w-full rounded-full border border-black/10 py-2 text-xs font-medium text-[#525260] transition-colors hover:bg-[#f4f2f8] hover:text-[#141418]"
            >
              Clear All Snapshots
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
