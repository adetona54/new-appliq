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
  /** Appended to the root div — lets callers vary size by breakpoint
      (e.g. render 56px below sm: and 68px above via two instances). */
  className?: string;
}

// Type scales with the ring instead of being fixed: the same component renders
// at 132px (detail hero), 68px (home rows) and 44px (pipeline cards), and a
// fixed 30px numeral overflowed the 34px inner circle of the smallest one.
// 0.23 keeps the 132px hero at its original ~30px.
const NUMERAL_RATIO = 0.23;
const PERCENT_RATIO = 0.66; // the "%" glyph, relative to the numeral
const CAPTION_RATIO = 0.076;

// Digits have no descender, but the line box reserves space for one, so a
// flex-centered numeral reads as sitting slightly high. Nudging down by a
// fraction of an em (not px) keeps the correction proportional at every size.
const OPTICAL_NUDGE_EM = 0.025;

export function CompletionRing({
  percent,
  size = 132,
  strokeWidth = 12,
  caption = "ready",
  className = "",
}: CompletionRingProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  const numeralSize = Math.round(size * NUMERAL_RATIO);
  const captionSize = Math.max(9, Math.round(size * CAPTION_RATIO));

  return (
    <div
      className={`relative shrink-0 ${className}`}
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
      {/* The numeral is centered on the ring's true center and stays there
          whether or not a caption exists — an always-rendered caption span
          (even an empty one) used to occupy a line box and shove the numeral
          visibly above center on every captionless ring. */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span
          className="font-display leading-none tabular-nums"
          style={{
            fontSize: numeralSize,
            transform: `translateY(${OPTICAL_NUDGE_EM}em)`,
          }}
        >
          {clamped}
          <span style={{ fontSize: `${PERCENT_RATIO}em` }}>%</span>
        </span>
      </div>
      {caption ? (
        // Positioned below the numeral rather than stacked with it, so adding a
        // caption never re-centers the number.
        <div
          className="absolute inset-x-0 flex justify-center"
          style={{ top: `${50 + NUMERAL_RATIO * 55}%` }}
        >
          <span
            className="font-label uppercase tracking-widest text-muted-ink"
            style={{ fontSize: captionSize }}
          >
            {caption}
          </span>
        </div>
      ) : null}
    </div>
  );
}
