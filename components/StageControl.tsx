"use client";

import { STAGE_META, STAGE_ORDER, type StageValue } from "@/components/StagePill";

// Tap-to-move stage control (Pillar 2). Five chips that wrap to fit a narrow
// card; the active stage is filled with its brand color, the rest are muted
// outlines you tap to move the opportunity. No drag-and-drop — same interaction
// on touch and desktop, resilient on flaky connections (CLAUDE.md mobile-first).
export function StageControl({
  value,
  onChange,
  disabled,
}: {
  value: StageValue;
  onChange: (stage: StageValue) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Pipeline stage"
      className="flex flex-wrap gap-1"
    >
      {STAGE_ORDER.map((stage) => {
        const meta = STAGE_META[stage];
        const active = stage === value;
        return (
          <button
            key={stage}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled || active}
            onClick={() => onChange(stage)}
            className={`rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide transition-colors disabled:cursor-default ${
              active
                ? meta.pill
                : "border border-ink/15 text-muted-ink hover:border-ink/40 hover:text-ink"
            }`}
          >
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
