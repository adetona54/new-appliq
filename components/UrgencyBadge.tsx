import { getUrgency, daysUntil, type Urgency } from "@/lib/urgency";

// Pillar 4 urgency, made legible at a glance. Consistent treatment everywhere
// (CLAUDE.md §4 "urgency is honest, not decorative") — hot=coral, warm=butter,
// cool=sky — all derived from the shared getUrgency() thresholds.
const URGENCY_STYLE: Record<Urgency, string> = {
  hot: "bg-coral/20 text-ink",
  warm: "bg-butter/50 text-ink",
  cool: "bg-sky/30 text-ink",
};

function label(deadline: Date, now: Date): string {
  const days = daysUntil(deadline, now);
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function UrgencyBadge({
  deadline,
}: {
  deadline: Date | string | null | undefined;
}) {
  if (!deadline) {
    return (
      <span className="inline-flex items-center rounded-full bg-ink/5 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide text-muted-ink">
        No deadline
      </span>
    );
  }

  const now = new Date();
  const date = deadline instanceof Date ? deadline : new Date(deadline);
  const urgency = getUrgency(date, now);
  if (!urgency) return null;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide ${URGENCY_STYLE[urgency]}`}
    >
      {label(date, now)}
    </span>
  );
}
