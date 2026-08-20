// Shared frame for the onboarding steps: a labelled step counter, a segmented
// progress bar, and the narrow single-column measure. Separate from the app
// shell because onboarding deliberately has no nav — there is exactly one thing
// to do on each screen.
//
// The bar is segments rather than a percentage fill because the steps are
// discrete and countable: a student should be able to see "two more screens",
// not estimate it from a bar's width.

const TOTAL_STEPS = 4;

export function OnboardingShell({
  step,
  eyebrow,
  children,
}: {
  step: number;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-16">
      <div className="flex items-center gap-3">
        <span className="font-label text-xs uppercase tracking-widest text-muted-ink">
          {eyebrow}
        </span>
        <span className="h-px flex-1 bg-ink/10" />
        <span className="font-label text-xs tabular-nums text-muted-ink">
          {step}/{TOTAL_STEPS}
        </span>
      </div>

      <ol
        aria-label={`Step ${step} of ${TOTAL_STEPS}`}
        className="mt-3 flex gap-1.5"
      >
        {Array.from({ length: TOTAL_STEPS }, (_, i) => {
          const n = i + 1;
          return (
            <li
              key={n}
              aria-current={n === step ? "step" : undefined}
              className={`h-1.5 flex-1 rounded-full ${
                n < step ? "bg-ink/25" : n === step ? "bg-lime" : "bg-ink/10"
              }`}
            />
          );
        })}
      </ol>

      {children}
    </main>
  );
}
