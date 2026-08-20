"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { OpportunityType } from "@prisma/client";
import { formatType } from "@/lib/format";
import { SubmitButton } from "@/components/SubmitButton";
import { ImportFromLink } from "@/components/ImportFromLink";
import { createOpportunity } from "@/app/opportunities/actions";
import type { ExtractedOpportunity } from "@/lib/link-extract";

// Pillar 6 — the create form side of "Add by Link". Whatever the reader found
// lands here as editable defaults; the user's Save press is the confirmation
// step. Nothing is auto-created (docs/decisions/pillar-6-add-by-link-spike.md).

const inputClass =
  "w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 text-sm outline-none focus:border-ink/40";
const labelClass = "font-label text-xs uppercase tracking-widest text-muted-ink";

export function NewOpportunityForm() {
  const [found, setFound] = useState<ExtractedOpportunity | null>(null);

  // Multiple candidate deadlines (per-institution tables, rounds) — the student
  // picks; we never guess on their behalf.
  const [chosenDeadline, setChosenDeadline] = useState<string>("");

  const single = found?.deadline?.kind === "single" ? found.deadline : null;
  const multiple = found?.deadline?.kind === "multiple" ? found.deadline : null;

  // A stale date is never prefilled — it's a dead call, not a deadline.
  const prefillDeadline =
    single && single.status !== "stale" ? single.isoDate : chosenDeadline || undefined;

  useEffect(() => {
    setChosenDeadline("");
  }, [found?.url]);

  // Remount form controls when a new extraction arrives so defaultValue flows in.
  const formKey = found?.url ?? "blank";

  return (
    <>
      <ImportFromLink onExtracted={setFound} />

      <form action={createOpportunity} className="mt-6 space-y-5" key={formKey}>
        <div className="space-y-1.5">
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            id="title"
            name="title"
            required
            defaultValue={found?.title ?? ""}
            placeholder="Chevening Scholarship 2026"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="type" className={labelClass}>
              Type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={found?.type ?? OpportunityType.SCHOLARSHIP}
              className={inputClass}
            >
              {Object.values(OpportunityType).map((type) => (
                <option key={type} value={type}>
                  {formatType(type)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="organization" className={labelClass}>
              Organization
            </label>
            <input
              id="organization"
              name="organization"
              defaultValue={found?.organization ?? ""}
              placeholder="Chevening / FCDO"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deadline" className={labelClass}>
            Deadline
          </label>
          <input
            id="deadline"
            name="deadline"
            type="date"
            defaultValue={prefillDeadline}
            className={inputClass}
          />

          {single?.status === "passed" && (
            <p className="text-xs text-muted-ink">
              That date has already passed — some programmes keep a late window
              open, but check before you rely on it.
            </p>
          )}
          {single?.status === "stale" && (
            <p className="text-xs text-coral">
              The only date this page states closed years ago — it looks like a
              dead call. Left blank on purpose.
            </p>
          )}
          {multiple && (
            <div className="space-y-1.5 pt-1">
              <p className="text-xs text-muted-ink">
                This page lists several deadlines. Pick the one that applies to
                you:
              </p>
              <div className="flex flex-wrap gap-2">
                {multiple.candidates!.map((c) => (
                  <button
                    key={c.isoDate}
                    type="button"
                    onClick={() => setChosenDeadline(c.isoDate)}
                    className={`rounded-md border px-2.5 py-1.5 font-label text-xs transition-colors ${
                      chosenDeadline === c.isoDate
                        ? "border-ink bg-lime text-ink"
                        : "border-ink/20 bg-white/60 hover:border-ink/50"
                    }`}
                  >
                    {c.isoDate}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="applicationUrl" className={labelClass}>
            Application link
          </label>
          <input
            id="applicationUrl"
            name="applicationUrl"
            type="url"
            defaultValue={found?.url ?? ""}
            placeholder="https://…"
            className={inputClass}
          />
        </div>

        {found?.materials && found.materials.length > 0 && (
          <div className="rounded-xl border border-ink/10 bg-white/40 p-4">
            <p className="font-label text-[10px] uppercase tracking-widest text-muted-ink">
              Documents this page asks for
            </p>
            <p className="mt-1 text-xs text-muted-ink">
              They&rsquo;ll start your checklist as Missing — untick anything
              you don&rsquo;t need.
            </p>
            <div className="mt-2 space-y-1.5">
              {found.materials.map((m) => (
                <label key={m} className="flex items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    name="material"
                    value={m}
                    defaultChecked
                    className="h-4 w-4 accent-lime"
                  />
                  {m}
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          <SubmitButton pendingLabel="Saving…">Save opportunity</SubmitButton>
          <Link
            href="/"
            className="font-label text-xs uppercase tracking-wide text-muted-ink hover:text-ink"
          >
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
