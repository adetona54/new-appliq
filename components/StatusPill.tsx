import type { MaterialStatusValue } from "@/lib/completion";

// The three-state document status (CLAUDE.md §4 "status pill / row states").
// This is the product's signature status pattern — icon + label + brand color,
// never a boolean checkbox. STATUS_META is the shared source both the read-only
// pill and the interactive StatusControl draw from, so the two never drift.
export const STATUS_ORDER: MaterialStatusValue[] = [
  "MISSING",
  "IN_PROGRESS",
  "READY",
];

export const STATUS_META: Record<
  MaterialStatusValue,
  { label: string; icon: string; pill: string; dot: string }
> = {
  MISSING: {
    label: "Missing",
    icon: "·",
    pill: "bg-ink/5 text-muted-ink",
    dot: "text-muted-ink",
  },
  IN_PROGRESS: {
    label: "In Progress",
    icon: "◐",
    pill: "bg-butter/50 text-ink",
    dot: "text-ink",
  },
  READY: {
    label: "Ready",
    icon: "✓",
    pill: "bg-lime text-ink",
    dot: "text-ink",
  },
};

export function StatusPill({ status }: { status: MaterialStatusValue }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label text-[11px] uppercase tracking-wide ${meta.pill}`}
    >
      <span aria-hidden className={`text-sm leading-none ${meta.dot}`}>
        {meta.icon}
      </span>
      {meta.label}
    </span>
  );
}
