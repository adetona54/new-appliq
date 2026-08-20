"use client";

import { useOptimistic, useTransition } from "react";
import type { StageValue } from "@/components/StagePill";
import { StageControl } from "@/components/StageControl";
import { updateStage } from "@/app/opportunities/actions";

// Single-opportunity stage control for the detail page — advance the pipeline
// stage right from where you're working the checklist. Optimistic like the
// board, reusing the same StageControl + updateStage action.
export function OpportunityStage({
  opportunityId,
  stage,
}: {
  opportunityId: string;
  stage: StageValue;
}) {
  const [, startTransition] = useTransition();
  const [optimisticStage, setStage] = useOptimistic(stage);

  function handleChange(next: StageValue) {
    startTransition(async () => {
      setStage(next);
      await updateStage(opportunityId, next);
    });
  }

  return (
    <div>
      <p className="mb-2 font-label text-xs uppercase tracking-widest text-muted-ink">
        Pipeline stage
      </p>
      <StageControl value={optimisticStage} onChange={handleChange} />
    </div>
  );
}
