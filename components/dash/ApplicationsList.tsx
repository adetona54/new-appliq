"use client";

import { useState } from "react";
import Link from "next/link";
import type { MaterialStatusValue } from "@/lib/completion";
import { UrgencyBadge } from "@/components/UrgencyBadge";

// The applications list — the reference design's smartest move: each row
// expands to show the actual document checklist, so the dashboard isn't a
// summary layer over the product, it IS the product (CLAUDE.md §1
// document-first). The row itself toggles; "open checklist →" navigates.

export interface ListApp {
  id: string;
  title: string;
  organization: string | null;
  deadlineIso: string | null;
  percent: number;
  ready: number;
  total: number;
  materials: { id: string; label: string; status: MaterialStatusValue }[];
}

const BOX_CLASS: Record<MaterialStatusValue, string> = {
  READY: "bg-lime",
  IN_PROGRESS: "bg-butter",
  MISSING: "bg-paper",
};
const BOX_GLYPH: Record<MaterialStatusValue, string> = {
  READY: "✓",
  IN_PROGRESS: "◐",
  MISSING: "·",
};
const PILL_CLASS: Record<MaterialStatusValue, string> = {
  READY: "bg-lime",
  IN_PROGRESS: "bg-butter",
  MISSING: "opacity-60",
};
const PILL_TEXT: Record<MaterialStatusValue, string> = {
  READY: "Ready",
  IN_PROGRESS: "In progress",
  MISSING: "Missing",
};

export function ApplicationsList({
  apps,
  defaultOpenId,
}: {
  apps: ListApp[];
  defaultOpenId?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId ?? null);

  return (
    <div className="flex flex-col gap-1.5 rounded-3xl border-[1.5px] border-ink bg-white/40 p-2">
      <div className="flex items-center justify-between px-3 py-2.5 font-label text-[11px] uppercase tracking-[0.08em] text-muted-ink">
        <span>Applications · {apps.length} active</span>
        <span className="hidden sm:inline">sorted by deadline</span>
      </div>

      {apps.map((app) => {
        const open = openId === app.id;
        return (
          <article
            key={app.id}
            className={`rounded-2xl border-[1.5px] border-ink bg-paper transition-transform ${
              open ? "" : "hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_var(--color-ink)]"
            }`}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : app.id)}
              className="grid min-h-16 w-full grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3.5 text-left sm:grid-cols-[1fr_auto_auto_auto_1.25rem]"
            >
              <span className="min-w-0">
                <span className="block truncate font-label text-[10px] uppercase tracking-[0.06em] text-muted-ink">
                  {app.organization ?? "Application"}
                </span>
                <span className="mt-0.5 block truncate text-[15px] font-semibold leading-snug">
                  {app.title}
                </span>
              </span>

              <span className="col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:justify-self-auto">
                <UrgencyBadge deadline={app.deadlineIso} />
              </span>

              <span
                aria-hidden
                className="hidden h-1.5 w-[90px] overflow-hidden rounded-full bg-ink/10 sm:col-start-3 sm:row-start-1 sm:block"
              >
                <span
                  className="block h-full bg-lime"
                  style={{ width: `${app.percent}%` }}
                />
              </span>

              <span className="hidden w-10 text-right font-label text-[11px] text-muted-ink sm:col-start-4 sm:row-start-1 sm:block">
                {app.percent}%
              </span>

              <span
                aria-hidden
                className={`hidden text-xs opacity-60 transition-transform sm:col-start-5 sm:row-start-1 sm:block ${
                  open ? "rotate-90" : ""
                }`}
              >
                ▸
              </span>
            </button>

            {open && (
              <div className="mt-1 flex flex-col gap-1.5 border-t border-dashed border-ink/20 px-4 pb-4 pt-3.5">
                {app.materials.length === 0 ? (
                  <p className="py-1 text-[13px] text-muted-ink">
                    No documents yet — the checklist is waiting to be built.
                  </p>
                ) : (
                  app.materials.map((m) => (
                    <div
                      key={m.id}
                      className="grid grid-cols-[18px_1fr_auto] items-center gap-2.5 py-0.5 text-[13px]"
                    >
                      <span
                        aria-hidden
                        className={`grid size-4 place-items-center rounded-[5px] border-[1.5px] border-ink text-[9px] font-bold ${BOX_CLASS[m.status]}`}
                      >
                        {BOX_GLYPH[m.status]}
                      </span>
                      <span
                        className={`min-w-0 leading-snug ${m.status === "READY" ? "text-ink/50 line-through" : ""}`}
                      >
                        {m.label}
                      </span>
                      <span
                        className={`rounded-full border border-ink px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.05em] ${PILL_CLASS[m.status]}`}
                      >
                        {PILL_TEXT[m.status]}
                      </span>
                    </div>
                  ))
                )}
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <span className="font-label text-[10px] uppercase tracking-[0.05em] text-muted-ink">
                    {app.ready} of {app.total} ready
                  </span>
                  <Link
                    href={`/opportunities/${app.id}`}
                    className="min-h-11 px-1 text-[13px] font-semibold text-ink underline decoration-lime decoration-2 underline-offset-4 active:opacity-70"
                  >
                    Open checklist →
                  </Link>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
