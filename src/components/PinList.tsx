'use client';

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
  if (pins.length === 0) return <p className="text-sm">Click the resume to drop a pin note (at least 3).</p>;
  return (
    <ol className="flex flex-col gap-2" data-testid="pin-list">
      {pins.map((p, i) => (
        <li
          key={p.id}
          className={`flex flex-col gap-2 rounded border p-2 text-sm ${p.id === activePinId ? 'border-foreground' : ''}`}
          onClick={() => onSelect?.(p.id)}
        >
          <span className="font-semibold">
            {i + 1}. Page {p.page}
          </span>
          {p.saved ? (
            <>
              <p>{p.note}</p>
              <button type="button" onClick={() => onDelete(p.id)} className="w-fit text-xs underline">
                Delete pin
              </button>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1">
                <span className="text-xs">Pin note</span>
                <textarea
                  className="rounded border p-1"
                  maxLength={500}
                  rows={2}
                  value={p.note}
                  autoFocus
                  onChange={(e) => onNoteChange(p.id, e.target.value)}
                />
              </label>
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={!p.note.trim()}
                  onClick={() => onSave(p.id)}
                  className="rounded bg-foreground px-2 py-1 text-xs text-background disabled:opacity-60"
                >
                  Save pin
                </button>
                <button type="button" onClick={() => onDelete(p.id)} className="text-xs underline">
                  Cancel
                </button>
              </div>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
