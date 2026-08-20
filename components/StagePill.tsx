import { STAGE_ORDER, type StageValue } from "@/lib/pipeline";

export { STAGE_ORDER };
export type { StageValue };

// Pillar 2 stage presentation — the shared source both the read-only StagePill
// and the interactive StageControl draw from, so they never drift (same idea as
// STATUS_META in StatusPill.tsx). Colors per CLAUDE.md §4 + the agreed mapping:
// Saved=lilac, Applied=butter, Interview=sky, Offer=lime (success),
// Rejected=muted/grey (de-emphasized). Coral stays reserved for deadline urgency.
export const STAGE_META: Record<
  StageValue,
  { label: string; pill: string; swatch: string }
> = {
  SAVED: { label: "Saved", pill: "bg-lilac text-ink", swatch: "bg-lilac" },
  APPLIED: { label: "Applied", pill: "bg-butter text-ink", swatch: "bg-butter" },
  INTERVIEW: { label: "Interview", pill: "bg-sky text-ink", swatch: "bg-sky" },
  OFFER: { label: "Offer", pill: "bg-lime text-ink", swatch: "bg-lime" },
  REJECTED: {
    label: "Rejected",
    pill: "bg-ink/10 text-muted-ink",
    swatch: "bg-ink/20",
  },
};

export function StagePill({ stage }: { stage: StageValue }) {
  const meta = STAGE_META[stage];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[11px] uppercase tracking-wide ${meta.pill}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${meta.swatch}`} />
      {meta.label}
    </span>
  );
}
