"use client";

import { useRef, useState, useTransition } from "react";
import { addMaterial } from "@/app/opportunities/actions";
import { kindForLabel } from "@/lib/material-templates";
import type { MaterialKindValue } from "@/lib/recommenders";

// Add a required item to the checklist. Kept inline at the bottom of the list
// so adding materials feels like part of working the checklist, not a separate
// mode.
//
// The kind toggle auto-follows what's being typed — "Recommendation letter"
// flips it to "Someone writes it" — until the student touches it, after which
// their choice sticks. Auto-detection alone would be presumptuous, and a manual
// toggle alone would be missed by everyone who is typing fast on a phone. The
// detector is the same kindForLabel() the server uses for link-extracted and
// onboarding items, so a label classifies identically wherever it enters.
export function AddMaterialForm({ opportunityId }: { opportunityId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [kind, setKind] = useState<MaterialKindValue>("DOCUMENT");
  const [overridden, setOverridden] = useState(false);

  function handleLabelChange(value: string) {
    if (overridden) return;
    setKind(kindForLabel(value));
  }

  function reset() {
    formRef.current?.reset();
    setKind("DOCUMENT");
    setOverridden(false);
  }

  return (
    <form
      ref={formRef}
      action={(formData) => {
        startTransition(async () => {
          await addMaterial(opportunityId, formData);
          reset();
        });
      }}
      className="pt-4"
    >
      <input type="hidden" name="kind" value={kind} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="label"
          required
          onChange={(e) => handleLabelChange(e.target.value)}
          placeholder="Add a document — e.g. “Personal statement”"
          aria-label="New document name"
          className="flex-1 rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
        />
        <button
          type="submit"
          disabled={isPending}
          className="min-h-11 rounded-md bg-ink px-4 py-2.5 font-label text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 active:opacity-70 disabled:opacity-50 sm:min-h-0 sm:py-2"
        >
          {isPending ? "Adding…" : "Add"}
        </button>
      </div>

      <div
        role="radiogroup"
        aria-label="Who produces this item"
        className="mt-2 flex gap-1.5 font-label text-[10px] uppercase tracking-wide"
      >
        {(["DOCUMENT", "RECOMMENDATION"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => {
              setKind(k);
              setOverridden(true);
            }}
            className={`min-h-9 rounded-full border px-3 py-1.5 transition-colors ${
              kind === k
                ? "border-ink bg-ink text-paper"
                : "border-ink/20 text-muted-ink hover:border-ink/40 hover:text-ink"
            }`}
          >
            {k === "DOCUMENT" ? "I write it" : "Someone writes it"}
          </button>
        ))}
      </div>
    </form>
  );
}
