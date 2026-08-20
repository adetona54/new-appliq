"use client";

import { useEffect } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { formatType } from "@/lib/format";
import { importFromLink, type ImportState } from "@/app/opportunities/import/actions";
import type { ExtractedOpportunity } from "@/lib/link-extract";

// Pillar 6 (Add by Link). Reads a pasted page and hands what it found to the
// create form as editable defaults; the user's Save is the confirmation.
// Nothing here writes. The evidence sentence under a found deadline is the
// trust device — "check we read this right" beats "trust the machine".

function Fetch() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="shrink-0 rounded-md bg-ink px-4 py-2.5 font-label text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Reading…" : "Read link"}
    </button>
  );
}

export function ImportFromLink({
  onExtracted,
}: {
  onExtracted?: (data: ExtractedOpportunity) => void;
}) {
  const [state, action] = useActionState<ImportState, FormData>(
    importFromLink,
    {},
  );
  const found = state.data;

  useEffect(() => {
    if (found && onExtracted) onExtracted(found);
  }, [found, onExtracted]);

  const deadline = found?.deadline;
  const single = deadline?.kind === "single" ? deadline : null;
  const multiple = deadline?.kind === "multiple" ? deadline : null;

  return (
    <div className="rounded-2xl border border-ink/10 bg-white/40 p-5">
      <p className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
        Add by link
      </p>
      <p className="mt-1.5 text-sm text-muted-ink">
        Paste the programme page and we&rsquo;ll fill in what we can read.
      </p>

      <form action={action} className="mt-3 flex gap-2">
        <input
          name="url"
          type="url"
          required
          placeholder="https://www.chevening.org/scholarship/…"
          className="min-w-0 flex-1 rounded-md border border-ink/15 bg-white/70 px-3 py-2.5 text-sm outline-none focus:border-ink/40"
        />
        <Fetch />
      </form>

      {state.error && (
        <p role="alert" className="mt-3 text-sm text-coral">
          {state.error}
        </p>
      )}

      {found && (
        <div className="mt-4 border-t border-ink/10 pt-4">
          <p className="font-label text-[10px] uppercase tracking-widest text-muted-ink">
            Found — check it, then adjust the form below
          </p>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 font-label text-[11px] uppercase tracking-wide text-muted-ink">
                Title
              </dt>
              <dd className="min-w-0 flex-1">{found.title}</dd>
            </div>
            {found.organization && (
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-label text-[11px] uppercase tracking-wide text-muted-ink">
                  Org
                </dt>
                <dd className="min-w-0 flex-1">{found.organization}</dd>
              </div>
            )}
            {found.type && (
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-label text-[11px] uppercase tracking-wide text-muted-ink">
                  Type
                </dt>
                <dd className="min-w-0 flex-1">{formatType(found.type)}</dd>
              </div>
            )}
          </dl>

          {single && (
            <div className="mt-3">
              <p className="font-label text-[10px] uppercase tracking-widest text-muted-ink">
                Deadline we read
              </p>
              <p className="mt-1 text-sm">
                <span className="font-medium">{single.isoDate}</span>
                {single.timeOfDay ? ` · ${single.timeOfDay}` : ""}
              </p>
              <blockquote className="mt-1.5 border-l-2 border-lime pl-2.5 text-xs leading-relaxed text-muted-ink">
                “{single.evidence}”
              </blockquote>
            </div>
          )}

          {multiple && (
            <p className="mt-3 text-sm text-muted-ink">
              Several deadlines on this page — pick yours in the form below.
            </p>
          )}

          {!deadline && (
            /* Honest about the fetch-level reality: JS-rendered pages and PDFs
               give the reader nothing to work with. */
            <p className="mt-3 font-label text-[10px] uppercase tracking-widest text-muted-ink">
              No deadline readable on that page — the field below is yours
            </p>
          )}

          {found.materials && found.materials.length > 0 && (
            <p className="mt-3 font-label text-[10px] uppercase tracking-widest text-muted-ink">
              {found.materials.length} document{found.materials.length === 1 ? "" : "s"} ticked
              into the checklist below
            </p>
          )}
        </div>
      )}
    </div>
  );
}
