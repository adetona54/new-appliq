"use client";

import { useRef, useTransition } from "react";
import { addMaterial } from "@/app/opportunities/actions";

// Add a required document to the checklist. Kept inline at the bottom of the
// list so adding materials feels like part of working the checklist, not a
// separate mode.
export function AddMaterialForm({ opportunityId }: { opportunityId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      action={(formData) => {
        startTransition(async () => {
          await addMaterial(opportunityId, formData);
          formRef.current?.reset();
        });
      }}
      className="flex flex-col gap-2 pt-4 sm:flex-row"
    >
      <input
        name="label"
        required
        placeholder="Add a document — e.g. “Personal statement”"
        aria-label="New document name"
        className="flex-1 rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
      />
      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 rounded-md bg-ink px-4 py-2.5 font-mono text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 active:opacity-70 disabled:opacity-50 sm:min-h-0 sm:py-2"
      >
        {isPending ? "Adding…" : "Add"}
      </button>
    </form>
  );
}
