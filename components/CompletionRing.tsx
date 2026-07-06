// Signature brand element (CLAUDE.md §4 "completion ring"): a circular SVG
// progress indicator showing % of documents Ready, lime on a faint ink track,
// with the numeral called out in the center. Presentational only — no hooks —
// so it renders on the server and inside client panels alike.

interface CompletionRingProps {
  percent: number;
  /** Diameter in px. */
  size?: number;
  strokeWidth?: number;
  /** Small caption under the numeral, e.g. "ready". */
  caption?: string;
}

export function CompletionRing({
  percent,
  size = 132,
  strokeWidth = 12,
  caption = "ready",
}: CompletionRingProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${clamped}% of documents ready`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-ink/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - dash}
          className="stroke-lime transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-3xl leading-none tabular-nums">
          {clamped}
          <span className="text-xl">%</span>
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-muted-ink">
          {caption}
        </span>
      </div>
    </div>
  );
}
