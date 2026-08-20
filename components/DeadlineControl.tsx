"use client";

import { useState, useTransition } from "react";
import { formatDate } from "@/lib/format";
import { updateDeadline } from "@/app/opportunities/actions";

// Inline deadline editor for the detail page. Display mode shows the date (or a
// prompt to set one); edit mode is a native date picker with Save/Cancel/Clear.
// Saving calls updateDeadline, which re-syncs the 7d/3d/morning-of reminders
// (Pillar 3) — the whole reason this control exists rather than a static label.

/** ISO datetime → `yyyy-mm-dd` (UTC) for the native date input. */
function toDateInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export function DeadlineControl({
  opportunityId,
  deadline,
}: {
  opportunityId: string;
  deadline: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(() => toDateInput(deadline));
  const [isPending, startTransition] = useTransition();

  function save(next: string | null) {
    startTransition(async () => {
      await updateDeadline(opportunityId, next);
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(toDateInput(deadline));
          setEditing(true);
        }}
        className="-ml-1 min-h-11 px-1 font-label text-xs text-muted-ink underline decoration-dotted decoration-ink/30 underline-offset-4 hover:text-ink active:text-ink"
      >
        {deadline ? `Deadline ${formatDate(deadline)} · edit` : "+ Set deadline"}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <input
        type="date"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={isPending}
        className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-2 py-2 font-label text-xs outline-none focus:border-ink/40"
      />
      <button
        type="button"
        onClick={() => save(value || null)}
        disabled={isPending}
        className="min-h-11 rounded-md bg-ink px-3 py-2 font-label text-[11px] uppercase tracking-wide text-paper hover:opacity-90 active:opacity-70 disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Save"}
      </button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        disabled={isPending}
        className="min-h-11 px-1 font-label text-[11px] uppercase tracking-wide text-muted-ink hover:text-ink disabled:opacity-50"
      >
        Cancel
      </button>
      {deadline && (
        <button
          type="button"
          onClick={() => save(null)}
          disabled={isPending}
          className="min-h-11 px-1 font-label text-[11px] uppercase tracking-wide text-muted-ink hover:text-coral disabled:opacity-50"
        >
          Clear
        </button>
      )}
    </span>
  );
}
