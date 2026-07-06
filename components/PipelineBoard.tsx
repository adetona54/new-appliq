"use client";

import { useOptimistic, useTransition } from "react";
import { groupByStage, type StageValue } from "@/lib/pipeline";
import { STAGE_META } from "@/components/StagePill";
import { updateStage } from "@/app/opportunities/actions";
import {
  PipelineCard,
  type PipelineOpportunity,
} from "@/components/PipelineCard";

// The interactive board (Pillar 2). Owns optimistic stage state for the whole
// list — tapping a card's stage moves it between columns instantly, then
// reconciles with the server via updateStage + revalidation. Same optimistic
// pattern as Pillar 1's ChecklistPanel.
export function PipelineBoard({
  opportunities,
}: {
  opportunities: PipelineOpportunity[];
}) {
  const [, startTransition] = useTransition();
  const [optimistic, applyStage] = useOptimistic(
    opportunities,
    (state, move: { id: string; stage: StageValue }) =>
      state.map((o) => (o.id === move.id ? { ...o, stage: move.stage } : o)),
  );

  function handleStageChange(id: string, stage: StageValue) {
    startTransition(async () => {
      applyStage({ id, stage });
      await updateStage(id, stage);
    });
  }

  const columns = groupByStage(optimistic);

  return (
    <div className="mt-8 flex gap-4 overflow-x-auto pb-4">
      {columns.map(({ stage, opportunities: cards }) => {
        const meta = STAGE_META[stage];
        return (
          <section key={stage} className="w-[264px] shrink-0">
            <div className="flex items-center gap-2 px-1">
              <span
                aria-hidden
                className={`h-2.5 w-2.5 rounded-full ${meta.swatch}`}
              />
              <h2 className="font-mono text-xs uppercase tracking-widest">
                {meta.label}
              </h2>
              <span className="font-mono text-xs text-muted-ink">
                {cards.length}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-3">
              {cards.length === 0 ? (
                <p className="rounded-xl border border-dashed border-ink/15 px-3 py-6 text-center font-mono text-[11px] uppercase tracking-wide text-muted-ink">
                  Empty
                </p>
              ) : (
                cards.map((opp) => (
                  <PipelineCard
                    key={opp.id}
                    opportunity={opp}
                    onStageChange={handleStageChange}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
