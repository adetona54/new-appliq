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
//
// Two presentations of the same groupByStage data, switched purely by CSS:
//   sm:+   the five-column kanban, unchanged.
//   <sm:   a vertical list grouped by stage with sticky stage headers. A
//          1384px horizontal scroll track on a 360px phone hid REJECTED four
//          swipes away and off-screen column counters entirely — vertical is
//          how this data is actually read on a phone (CLAUDE.md §3).
// Stage movement is identical in both: the card's tap-a-chip control.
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
    <>
      {/* sm:+ — the kanban */}
      <div className="mt-8 hidden gap-4 overflow-x-auto pb-4 sm:flex">
        {columns.map(({ stage, opportunities: cards }) => {
          const meta = STAGE_META[stage];
          return (
            <section key={stage} className="w-[264px] shrink-0">
              <div className="flex items-center gap-2 px-1">
                <span
                  aria-hidden
                  className={`h-2.5 w-2.5 rounded-full ${meta.swatch}`}
                />
                <h2 className="font-label text-xs uppercase tracking-widest">
                  {meta.label}
                </h2>
                <span className="font-label text-xs text-muted-ink">
                  {cards.length}
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-3">
                {cards.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-ink/15 px-3 py-6 text-center font-label text-[11px] uppercase tracking-wide text-muted-ink">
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

      {/* <sm: — stage-grouped vertical list.
          Sticky headers keep the current stage legible mid-scroll; empty
          stages collapse to a muted line so all five stages stay visible
          without five dashed boxes. */}
      <div className="mt-8 space-y-7 sm:hidden">
        {columns.map(({ stage, opportunities: cards }) => {
          const meta = STAGE_META[stage];
          return (
            <section key={stage}>
              <div className="sticky top-0 z-10 -mx-1 flex items-center gap-2 bg-paper/95 px-1 py-2 backdrop-blur-sm">
                <span
                  aria-hidden
                  className={`h-2.5 w-2.5 rounded-full ${meta.swatch}`}
                />
                <h2 className="font-label text-xs uppercase tracking-widest">
                  {meta.label}
                </h2>
                <span className="font-label text-xs text-muted-ink">
                  {cards.length}
                </span>
              </div>

              {cards.length === 0 ? (
                <p className="px-1 py-1.5 font-label text-[10px] uppercase tracking-wide text-muted-ink/70">
                  Nothing here
                </p>
              ) : (
                <div className="mt-2 flex flex-col gap-3">
                  {cards.map((opp) => (
                    <PipelineCard
                      key={opp.id}
                      opportunity={opp}
                      onStageChange={handleStageChange}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
