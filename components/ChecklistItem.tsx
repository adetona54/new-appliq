"use client";

import { useState, useTransition } from "react";
import type { MaterialStatusValue } from "@/lib/completion";
import { StatusControl } from "@/components/StatusControl";
import { updateMaterial, deleteMaterial } from "@/app/opportunities/actions";

export interface ChecklistMaterial {
  id: string;
  label: string;
  note: string | null;
  status: MaterialStatusValue;
}

// A single checklist row. Status changes are optimistic (owned by the parent
// panel via onStatusChange, so the completion ring reacts instantly on slow
// connections). Edit/delete are less frequent and go straight through their
// server actions + revalidation.
//
// Layout: one row at sm:+ (status | label | actions). Below sm: the label
// gets the full width first — this is the core wedge, and a 360px row with
// ~215px of fixed controls left the document name ~50px — then a controls
// row with status on the left and edit/delete on the right, sized for
// thumbs. The duplicated actions block is the price of one DOM serving both
// layouts; each variant is display:none outside its breakpoint, so neither
// is focusable in the wrong context.
export function ChecklistItem({
  material,
  onStatusChange,
}: {
  material: ChecklistMaterial;
  onStatusChange: (id: string, status: MaterialStatusValue) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      await deleteMaterial(material.id);
    });
  }

  if (editing) {
    return (
      <form
        action={(formData) => {
          startTransition(async () => {
            await updateMaterial(material.id, formData);
            setEditing(false);
          });
        }}
        className="flex flex-col gap-2 border-b border-ink/10 py-4"
      >
        <input
          name="label"
          defaultValue={material.label}
          required
          aria-label="Document name"
          className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
        <input
          name="note"
          defaultValue={material.note ?? ""}
          placeholder="Note — e.g. “650 words · final” or “Requested Apr 18”"
          aria-label="Note"
          className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
        <div className="flex gap-2 font-mono text-xs uppercase tracking-wide">
          <button
            type="submit"
            disabled={isPending}
            className="min-h-11 rounded-full bg-ink px-4 py-2.5 text-paper hover:opacity-90 active:opacity-70 disabled:opacity-50 sm:min-h-0 sm:py-1.5"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-11 rounded-full px-4 py-2.5 text-muted-ink hover:bg-ink/5 active:bg-ink/10 sm:min-h-0 sm:py-1.5"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3 border-b border-ink/10 py-4 sm:flex-row sm:items-center sm:gap-4">
      {/* Label owns the width on mobile; sits between the controls on sm:+. */}
      <div className="order-1 min-w-0 flex-1 sm:order-2">
        <p className="text-sm font-medium leading-snug">{material.label}</p>
        {material.note && (
          <p className="mt-0.5 truncate font-mono text-xs text-muted-ink">
            {material.note}
          </p>
        )}
      </div>

      {/* Mobile controls row: status left, actions right, thumb-sized. */}
      <div className="order-2 flex items-center justify-between gap-3 sm:hidden">
        <StatusControl
          value={material.status}
          onChange={(status) => onStatusChange(material.id, status)}
        />
        <div className="flex shrink-0 items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-muted-ink">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 rounded-full px-3 text-center hover:bg-ink/5 active:bg-ink/10"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleDelete}
            className="min-h-11 min-w-11 rounded-full hover:bg-coral/20 active:bg-coral/30 disabled:opacity-50"
            aria-label={`Delete ${material.label}`}
          >
            ✕
          </button>
        </div>
      </div>

      {/* sm:+ keeps the original single row: status left, compact actions right. */}
      <div className="hidden shrink-0 sm:order-1 sm:block">
        <StatusControl
          value={material.status}
          onChange={(status) => onStatusChange(material.id, status)}
        />
      </div>
      <div className="hidden shrink-0 items-center gap-1 font-mono text-xs uppercase tracking-wide text-muted-ink sm:order-3 sm:flex">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded-full px-2 py-1 hover:bg-ink/5"
        >
          Edit
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={handleDelete}
          className="rounded-full px-2 py-1 hover:bg-coral/20 disabled:opacity-50"
          aria-label={`Delete ${material.label}`}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
