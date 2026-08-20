// Shared frame for the three onboarding steps: a mono step counter and the
// narrow single-column measure. Separate from the app shell because onboarding
// deliberately has no nav — there is exactly one thing to do on each screen.

const TOTAL_STEPS = 3;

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
      {children}
    </main>
  );
}
