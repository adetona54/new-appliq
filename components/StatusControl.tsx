"use client";

import type { MaterialStatusValue } from "@/lib/completion";
import { STATUS_META, STATUS_ORDER } from "@/components/StatusPill";

// Segmented three-way control for setting a material's state. Three explicit
// buttons (not a toggle) because the state is genuinely three-valued
// (Missing/In Progress/Ready) — a checkbox would erase the middle state that
// makes the checklist honest.
export function StatusControl({
  value,
  onChange,
  disabled,
}: {
  value: MaterialStatusValue;
  onChange: (status: MaterialStatusValue) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Document status"
      className="inline-flex overflow-hidden rounded-full border border-ink/10"
    >
      {STATUS_ORDER.map((status) => {
        const meta = STATUS_META[status];
        const active = status === value;
        return (
          <button
            key={status}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={meta.label}
            title={meta.label}
            disabled={disabled}
            onClick={() => onChange(status)}
            className={`flex h-11 w-12 items-center justify-center text-base transition-colors disabled:opacity-50 sm:h-8 sm:w-9 sm:text-sm ${
              active
                ? meta.pill
                : "bg-transparent text-muted-ink hover:bg-ink/5 active:bg-ink/10"
            }`}
          >
            <span aria-hidden>{meta.icon}</span>
          </button>
        );
      })}
    </div>
  );
}
