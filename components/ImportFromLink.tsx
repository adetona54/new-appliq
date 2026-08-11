"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { formatType } from "@/lib/format";
import { importFromLink, type ImportState } from "@/app/opportunities/import/actions";

// Pillar 6 (Add by Link) — first slice. Reads a pasted page and offers what it
// found; the user confirms before anything is created. Nothing here writes.

function Fetch() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="shrink-0 rounded-md bg-ink px-4 py-2.5 font-mono text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Reading…" : "Read link"}
    </button>
  );
}

export function ImportFromLink() {
  const [state, action] = useActionState<ImportState, FormData>(
    importFromLink,
    {},
  );
  const found = state.data;

  return (
    <div className="rounded-2xl border border-ink/10 bg-white/40 p-5">
      <p className="font-mono text-[11px] uppercase tracking-widest text-muted-ink">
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
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-ink">
            Found — check it, then copy into the form below
          </p>
          <dl className="mt-2 space-y-1.5 text-sm">
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 font-mono text-[11px] uppercase tracking-wide text-muted-ink">
                Title
              </dt>
              <dd className="min-w-0 flex-1">{found.title}</dd>
            </div>
            {found.organization && (
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-mono text-[11px] uppercase tracking-wide text-muted-ink">
                  Org
                </dt>
                <dd className="min-w-0 flex-1">{found.organization}</dd>
              </div>
            )}
            {found.type && (
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 font-mono text-[11px] uppercase tracking-wide text-muted-ink">
                  Type
                </dt>
                <dd className="min-w-0 flex-1">{formatType(found.type)}</dd>
              </div>
            )}
          </dl>

          {/* Honest about the half that isn't built. The deadline is the field
              users most want auto-filled, and pretending otherwise would be
              worse than saying so. */}
          <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-muted-ink">
            Deadline and documents still need adding by hand
          </p>
        </div>
      )}
    </div>
  );
}
