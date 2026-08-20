import { OpportunityType } from "@prisma/client";
import { formatType } from "@/lib/format";
import { createFirstOpportunity } from "@/app/welcome/actions";
import { OnboardingShell } from "@/components/OnboardingShell";
import { SubmitButton } from "@/components/SubmitButton";

export const dynamic = "force-dynamic";

// Step 3 of 4. Four fields, one of them required. The full opportunity form
// (/opportunities/new) has more — this is deliberately the short version,
// because the point of onboarding is to reach a populated checklist fast.
export default async function FirstOpportunityPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <OnboardingShell step={3} eyebrow="Your first opportunity">
      <h1 className="mt-4 font-display text-4xl leading-tight">
        What are you <em>applying</em> for?
      </h1>
      <p className="mt-3 text-sm text-muted-ink">
        Chevening, Mastercard Foundation Scholars, a summer internship — start
        with whichever deadline is closest.
      </p>

      <form action={createFirstOpportunity} className="mt-8 space-y-4">
        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Title
          </span>
          <input
            name="title"
            required
            autoFocus
            placeholder="Chevening Scholarship 2027"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
          {error === "title" && (
            <span role="alert" className="mt-1.5 block text-sm text-coral">
              Give it a title so you can find it later.
            </span>
          )}
        </label>

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Type
          </span>
          <select
            name="type"
            defaultValue={OpportunityType.SCHOLARSHIP}
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          >
            {Object.values(OpportunityType).map((t) => (
              <option key={t} value={t}>
                {formatType(t)}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block font-label text-[10px] text-muted-ink">
            This picks your starter document list on the next screen.
          </span>
        </label>

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Organization <span className="normal-case tracking-normal">(optional)</span>
          </span>
          <input
            name="organization"
            placeholder="UK Government"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 outline-none focus:border-ink/40"
          />
        </label>

        <label className="block">
          <span className="font-label text-[11px] uppercase tracking-widest text-muted-ink">
            Deadline <span className="normal-case tracking-normal">(optional)</span>
          </span>
          <input
            name="deadline"
            type="date"
            className="mt-1.5 w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 font-label text-sm outline-none focus:border-ink/40"
          />
          <span className="mt-1.5 block font-label text-[10px] text-muted-ink">
            Add one and we&rsquo;ll remind you 7 days out, 3 days out, and that
            morning.
          </span>
        </label>

        <SubmitButton className="mt-2 w-full rounded-md bg-lime px-5 py-3 font-label text-xs uppercase tracking-wide text-ink transition-opacity hover:opacity-90 disabled:opacity-50">
          Continue
        </SubmitButton>
      </form>
    </OnboardingShell>
  );
}
