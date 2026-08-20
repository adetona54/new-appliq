"use client";

import Link from "next/link";
import type { StageValue } from "@/components/StagePill";
import { formatType } from "@/lib/format";
import { CompletionRing } from "@/components/CompletionRing";
import { UrgencyBadge } from "@/components/UrgencyBadge";
import { StageControl } from "@/components/StageControl";

export interface PipelineOpportunity {
  id: string;
  title: string;
  type: string;
  organization: string | null;
  deadline: Date | string | null;
  stage: StageValue;
  ready: number;
  total: number;
}

// One opportunity on the pipeline board: identity + urgency + readiness at a
// glance, and the tap-to-move stage control.
export function PipelineCard({
  opportunity,
  onStageChange,
}: {
  opportunity: PipelineOpportunity;
  onStageChange: (id: string, stage: StageValue) => void;
}) {
  const { ready, total } = opportunity;
  const percent = total === 0 ? 0 : Math.round((ready / total) * 100);

  return (
    <article className="rounded-xl border border-ink/10 bg-paper p-4">
      <Link href={`/opportunities/${opportunity.id}`} className="block group">
        <p className="truncate font-label text-[10px] uppercase tracking-widest text-muted-ink">
          {formatType(opportunity.type)}
          {opportunity.organization ? ` · ${opportunity.organization}` : ""}
        </p>
        <p className="mt-1 line-clamp-2 font-display text-lg leading-snug group-hover:underline decoration-lime decoration-2 underline-offset-2">
          {opportunity.title}
        </p>
      </Link>

      <div className="mt-3 flex items-center gap-3">
        <CompletionRing percent={percent} size={44} strokeWidth={5} caption="" />
        <div className="min-w-0">
          <p className="font-display text-base tabular-nums">
            {ready}
            <span className="text-muted-ink">/{total}</span>
            <span className="ml-1 font-sans text-xs text-muted-ink">ready</span>
          </p>
          <div className="mt-1">
            <UrgencyBadge deadline={opportunity.deadline} />
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-ink/10 pt-3">
        <StageControl
          value={opportunity.stage}
          onChange={(stage) => onStageChange(opportunity.id, stage)}
        />
      </div>
    </article>
  );
}
