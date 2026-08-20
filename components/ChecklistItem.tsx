"use client";

import { useState, useTransition } from "react";
import { PaperPlaneTilt } from "@phosphor-icons/react";
import type { MaterialStatusValue } from "@/lib/completion";
import {
  describeRecommender,
  recommenderState,
  recommenderStateLabel,
  type MaterialKindValue,
  type RecommenderState,
} from "@/lib/recommenders";
import { formatDate } from "@/lib/format";
import { StatusControl } from "@/components/StatusControl";
import {
  updateMaterial,
  deleteMaterial,
  markRecommenderRequested,
} from "@/app/opportunities/actions";

export interface ChecklistMaterial {
  id: string;
  label: string;
  note: string | null;
  status: MaterialStatusValue;
  kind: MaterialKindValue;
  // ISO strings, not Dates — these cross the server/client boundary.
  recommenderName: string | null;
  recommenderEmail: string | null;
  requestedAt: string | null;
  dueDate: string | null;
}

// Same urgency vocabulary as LetterWatch and UrgencyBadge — coral for late,
// butter for unstarted (CLAUDE.md §4: no per-screen urgency treatments).
const STATE_PILL: Record<RecommenderState, string> = {
  OVERDUE: "bg-coral text-paper",
  NUDGE: "bg-coral text-paper",
  UNASSIGNED: "bg-butter text-ink",
  NOT_ASKED: "bg-butter text-ink",
  WAITING: "bg-paper text-ink",
  RECEIVED: "bg-lime text-ink",
};

/** ISO string → Date, tolerating null. Keeps the pure lib API Date-based. */
function toDate(iso: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** `yyyy-mm-dd` for a date input's defaultValue. */
function toDateInput(iso: string | null): string {
  return iso ? iso.slice(0, 10) : "";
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
//
// RECOMMENDATION rows carry one extra line — who you're waiting on and what to
// do about it — plus a one-tap "Asked" button while nobody has been asked yet.
// They stay rows on the same list rather than moving to a panel of their own:
// a letter is a required material, and splitting it out would put the wedge in
// competition with itself.
export function ChecklistItem({
  material,
  suggestedLetterDue,
  onStatusChange,
}: {
  material: ChecklistMaterial;
  /** `yyyy-mm-dd` offered when a letter has no due date of its own. */
  suggestedLetterDue?: string | null;
  onStatusChange: (id: string, status: MaterialStatusValue) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [kind, setKind] = useState<MaterialKindValue>(material.kind);
  const [isPending, startTransition] = useTransition();

  const isLetter = material.kind === "RECOMMENDATION";
  const letter = {
    status: material.status,
    kind: material.kind,
    recommenderName: material.recommenderName,
    requestedAt: toDate(material.requestedAt),
    dueDate: toDate(material.dueDate),
  };
  const state = isLetter ? recommenderState(letter) : null;

  function handleDelete() {
    startTransition(async () => {
      await deleteMaterial(material.id);
    });
  }

  function handleAskedToday() {
    startTransition(async () => {
      await markRecommenderRequested(material.id);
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

        {/* Kind switch. A student who typed "Reference from Dr Okoro" as a plain
            document needs a way to start tracking it as a letter — and the way
            back, when the keyword guess was wrong. */}
        <input type="hidden" name="kind" value={kind} />
        <div
          role="radiogroup"
          aria-label="What kind of item is this"
          className="flex gap-1.5 font-label text-[11px] uppercase tracking-wide"
        >
          {(["DOCUMENT", "RECOMMENDATION"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`min-h-11 rounded-full border-[1.5px] px-3.5 py-2 transition-colors sm:min-h-0 sm:py-1.5 ${
                kind === k
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/20 text-muted-ink hover:border-ink/40 hover:text-ink"
              }`}
            >
              {k === "DOCUMENT" ? "I write it" : "Someone writes it"}
            </button>
          ))}
        </div>

        {kind === "RECOMMENDATION" && (
          <div className="flex flex-col gap-2 rounded-lg border border-ink/15 bg-white/40 p-3">
            <p className="font-label text-[10px] uppercase tracking-[0.12em] text-muted-ink">
              Who you&rsquo;re waiting on
            </p>
            <input
              name="recommenderName"
              defaultValue={material.recommenderName ?? ""}
              placeholder="Name — e.g. “Prof. Adeyemi”"
              aria-label="Recommender name"
              className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
            />
            <input
              name="recommenderEmail"
              type="email"
              defaultValue={material.recommenderEmail ?? ""}
              placeholder="Email (optional)"
              aria-label="Recommender email"
              className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-3 py-2 text-sm outline-none focus:border-ink/40"
            />
            <label className="flex flex-col gap-1 font-label text-[10px] uppercase tracking-[0.12em] text-muted-ink">
              Asked on
              <input
                name="requestedAt"
                type="date"
                defaultValue={toDateInput(material.requestedAt)}
                className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-3 py-2 font-sans text-sm normal-case tracking-normal text-ink outline-none focus:border-ink/40"
              />
            </label>
            <label className="flex flex-col gap-1 font-label text-[10px] uppercase tracking-[0.12em] text-muted-ink">
              Letter due
              <input
                name="dueDate"
                type="date"
                defaultValue={
                  toDateInput(material.dueDate) || (suggestedLetterDue ?? "")
                }
                className="min-h-11 rounded-md border border-ink/15 bg-white/60 px-3 py-2 font-sans text-sm normal-case tracking-normal text-ink outline-none focus:border-ink/40"
              />
              <span className="normal-case tracking-normal">
                Two weeks before the application deadline — a letter that lands
                on the deadline landed late.
              </span>
            </label>
          </div>
        )}

        <div className="flex gap-2 font-label text-xs uppercase tracking-wide">
          <button
            type="submit"
            disabled={isPending}
            className="min-h-11 rounded-full bg-ink px-4 py-2.5 text-paper hover:opacity-90 active:opacity-70 disabled:opacity-50 sm:min-h-0 sm:py-1.5"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setKind(material.kind);
              setEditing(false);
            }}
            className="min-h-11 rounded-full px-4 py-2.5 text-muted-ink hover:bg-ink/5 active:bg-ink/10 sm:min-h-0 sm:py-1.5"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  const askedButton =
    state === "UNASSIGNED" || state === "NOT_ASKED" ? (
      <button
        type="button"
        disabled={isPending || state === "UNASSIGNED"}
        onClick={handleAskedToday}
        title={
          state === "UNASSIGNED"
            ? "Add a recommender first"
            : "Record that you asked them today"
        }
        className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink px-3 text-ink transition-colors hover:bg-lime disabled:cursor-not-allowed disabled:opacity-40"
      >
        <PaperPlaneTilt size={13} weight="bold" aria-hidden />
        Asked
      </button>
    ) : null;

  return (
    <div className="flex flex-col gap-3 border-b border-ink/10 py-4 sm:flex-row sm:items-center sm:gap-4">
      {/* Label owns the width on mobile; sits between the controls on sm:+. */}
      <div className="order-1 min-w-0 flex-1 sm:order-2">
        <p className="text-sm font-medium leading-snug">{material.label}</p>

        {isLetter && state && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={`shrink-0 rounded-full border border-ink px-2 py-0.5 font-label text-[9px] uppercase tracking-[0.05em] ${STATE_PILL[state]}`}
            >
              {recommenderStateLabel(state)}
            </span>
            <span className="min-w-0 text-xs text-muted-ink">
              {describeRecommender(letter)}
            </span>
            {material.dueDate && (
              <span className="shrink-0 font-label text-[10px] uppercase tracking-[0.06em] text-muted-ink">
                due {formatDate(material.dueDate)}
              </span>
            )}
          </div>
        )}

        {material.note && (
          <p className="mt-0.5 truncate font-label text-xs text-muted-ink">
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
        <div className="flex shrink-0 items-center gap-1.5 font-label text-xs uppercase tracking-wide text-muted-ink">
          {askedButton && (
            <span className="flex min-h-11 items-center">{askedButton}</span>
          )}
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
      <div className="hidden shrink-0 items-center gap-1 font-label text-xs uppercase tracking-wide text-muted-ink sm:order-3 sm:flex">
        {askedButton && <span className="py-1">{askedButton}</span>}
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
