"use client";

import { useOptimistic, useTransition } from "react";
import type { MaterialStatusValue } from "@/lib/completion";
import { computeCompletion } from "@/lib/completion";
import { updateMaterialStatus } from "@/app/opportunities/actions";
import { CompletionRing } from "@/components/CompletionRing";
import { ChecklistItem, type ChecklistMaterial } from "@/components/ChecklistItem";
import { AddMaterialForm } from "@/components/AddMaterialForm";

// The interactive heart of Pillar 1. Owns the checklist's optimistic status
// state so the completion ring and the counts update the instant a student taps
// a status — no round-trip wait on a shaky connection — then reconciles with
// the server via updateMaterialStatus + revalidation.
export function ChecklistPanel({
  opportunityId,
  materials,
  suggestedLetterDue,
}: {
  opportunityId: string;
  materials: ChecklistMaterial[];
  /** `yyyy-mm-dd`, two weeks before this opportunity's deadline. */
  suggestedLetterDue?: string | null;
}) {
  const [, startTransition] = useTransition();
  const [optimisticMaterials, applyStatus] = useOptimistic(
    materials,
    (state, update: { id: string; status: MaterialStatusValue }) =>
      state.map((m) =>
        m.id === update.id ? { ...m, status: update.status } : m,
      ),
  );

  const completion = computeCompletion(optimisticMaterials);

  function handleStatusChange(id: string, status: MaterialStatusValue) {
    startTransition(async () => {
      applyStatus({ id, status });
      await updateMaterialStatus(id, status);
    });
  }

  return (
    <section className="mt-8 rounded-2xl border border-ink/10 bg-white/40 p-6 sm:p-8">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
        <CompletionRing percent={completion.percent} />
        <div>
          <p className="font-label text-xs uppercase tracking-widest text-muted-ink">
            Documents
          </p>
          <p className="mt-1 font-display text-2xl">
            {completion.ready} of {completion.total} ready
          </p>
          <p className="mt-1 text-sm text-muted-ink">
            {completion.inProgress} in progress · {completion.missing} missing
          </p>
        </div>
      </div>

      <div className="mt-8">
        {optimisticMaterials.length === 0 ? (
          <p className="border-t border-ink/10 py-8 text-center text-sm text-muted-ink">
            No documents yet. Add the first thing this application asks for.
          </p>
        ) : (
          <div className="border-t border-ink/10">
            {optimisticMaterials.map((material) => (
              <ChecklistItem
                key={material.id}
                material={material}
                suggestedLetterDue={suggestedLetterDue}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
        <AddMaterialForm opportunityId={opportunityId} />
      </div>
    </section>
  );
}
