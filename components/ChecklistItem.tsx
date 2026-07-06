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
export function ChecklistItem({
  material,
  onStatusChange,
}: {
  material: ChecklistMaterial;
  onStatusChange: (id: string, status: MaterialStatusValue) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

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
          className="rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
        <input
          name="note"
          defaultValue={material.note ?? ""}
          placeholder="Note — e.g. “650 words · final” or “Requested Apr 18”"
          aria-label="Note"
          className="rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
        <div className="flex gap-2 font-mono text-xs uppercase tracking-wide">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-full bg-ink px-3 py-1.5 text-paper disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-full px-3 py-1.5 text-muted-ink hover:bg-ink/5"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex items-center gap-4 border-b border-ink/10 py-4">
      <StatusControl
        value={material.status}
        onChange={(status) => onStatusChange(material.id, status)}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{material.label}</p>
        {material.note && (
          <p className="truncate font-mono text-xs text-muted-ink">
            {material.note}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1 font-mono text-xs uppercase tracking-wide text-muted-ink">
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
          onClick={() => {
            startTransition(async () => {
              await deleteMaterial(material.id);
            });
          }}
          className="rounded-full px-2 py-1 hover:bg-coral/20 disabled:opacity-50"
          aria-label={`Delete ${material.label}`}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
