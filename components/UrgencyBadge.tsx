import { getUrgency, daysUntil, type Urgency } from "@/lib/urgency";

// Pillar 4 urgency, made legible at a glance. Consistent treatment everywhere
// (CLAUDE.md §4 "urgency is honest, not decorative") — hot=coral, warm=butter,
// cool=lilac — all derived from the shared getUrgency() thresholds.
// Filled with an ink border (poster language) since the dashboard redesign:
// at 20–50% tints these read as decoration, not signal.
const URGENCY_STYLE: Record<Urgency, string> = {
  hot: "bg-coral text-paper",
  warm: "bg-butter text-ink",
  cool: "bg-lilac text-ink",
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
      <span className="inline-flex items-center rounded-full border border-ink/15 bg-ink/5 px-2.5 py-0.5 font-label text-[11px] uppercase tracking-wide text-muted-ink">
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
      className={`inline-flex items-center rounded-full border border-ink px-2.5 py-0.5 font-label text-[11px] font-medium uppercase tracking-wide ${URGENCY_STYLE[urgency]}`}
    >
      {label(date, now)}
    </span>
  );
}
