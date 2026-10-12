'use client';

import { AnimatePresence, motion } from 'motion/react';

export type EditablePin = { id: string; page: number; x: number; y: number; note: string; saved: boolean };

export function PinList({
  pins,
  activePinId,
  onNoteChange,
  onSave,
  onDelete,
  onSelect,
}: {
  pins: EditablePin[];
  activePinId?: string;
  onNoteChange: (id: string, note: string) => void;
  onSave: (id: string) => void;
  onDelete: (id: string) => void;
  onSelect?: (id: string) => void;
}) {
  if (pins.length === 0)
    return (
      <p className="rounded-xl border border-dashed border-separator px-4 py-6 text-center text-subhead text-label-2">
        Click the resume to drop a pin note (at least 3).
      </p>
    );
  return (
    <ol className="flex flex-col gap-2" data-testid="pin-list">
      <AnimatePresence initial={false}>
        {pins.map((p, i) => {
          const active = p.id === activePinId;
          return (
            <motion.li
              key={p.id}
              layout="position"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className={`flex flex-col gap-2 rounded-[1rem] border bg-surface p-3 text-subhead transition-[border-color,box-shadow] ${
                active ? 'border-accent-fill shadow-[0_0_0_1px_var(--accent-fill)]' : 'border-hairline'
              }`}
              onClick={() => onSelect?.(p.id)}
            >
              <span className="flex items-center gap-2 text-footnote font-semibold text-label-2">
                <span className="tabular flex h-5 w-5 items-center justify-center rounded-full bg-[#0071e3] text-[0.6875rem] font-bold text-white">{i + 1}</span>
                Page {p.page}
              </span>
              {p.saved ? (
                <>
                  <p className="text-label">{p.note}</p>
                  <button type="button" onClick={() => onDelete(p.id)} className="w-fit rounded text-footnote font-medium text-error hover:underline">
                    Delete pin
                  </button>
                </>
              ) : (
                <>
                  <label className="flex flex-col gap-1.5">
                    <span className="field-label text-footnote">Pin note</span>
                    <textarea className="input text-subhead" maxLength={500} rows={2} value={p.note} autoFocus onChange={(e) => onNoteChange(p.id, e.target.value)} />
                  </label>
                  <div className="flex items-center gap-2">
                    <button type="button" disabled={!p.note.trim()} onClick={() => onSave(p.id)} className="btn btn-primary btn-sm">
                      Save pin
                    </button>
                    <button type="button" onClick={() => onDelete(p.id)} className="btn btn-plain btn-sm">
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}
