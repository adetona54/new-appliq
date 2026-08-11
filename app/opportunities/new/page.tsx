import Link from "next/link";
import { OpportunityType } from "@prisma/client";
import { formatType } from "@/lib/format";
import { SubmitButton } from "@/components/SubmitButton";
import { ImportFromLink } from "@/components/ImportFromLink";
import { createOpportunity } from "@/app/opportunities/actions";

const inputClass =
  "w-full rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 text-sm outline-none focus:border-ink/40";
const labelClass =
  "font-mono text-xs uppercase tracking-widest text-muted-ink";

export default function NewOpportunityPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-16">
      <Link
        href="/"
        className="font-mono text-xs uppercase tracking-widest text-muted-ink hover:text-ink"
      >
        ← All applications
      </Link>

      <h1 className="mt-6 font-serif text-4xl leading-tight">
        Track a new <em>opportunity</em>.
      </h1>
      <p className="mt-2 text-sm text-muted-ink">
        The details you have now are enough — you&rsquo;ll build the document
        checklist next.
      </p>

      <div className="mt-8">
        <ImportFromLink />
      </div>

      <form action={createOpportunity} className="mt-6 space-y-5">
        <div className="space-y-1.5">
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            id="title"
            name="title"
            required
            placeholder="Chevening Scholarship 2026"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="type" className={labelClass}>
              Type
            </label>
            <select
              id="type"
              name="type"
              defaultValue={OpportunityType.SCHOLARSHIP}
              className={inputClass}
            >
              {Object.values(OpportunityType).map((type) => (
                <option key={type} value={type}>
                  {formatType(type)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="organization" className={labelClass}>
              Organization
            </label>
            <input
              id="organization"
              name="organization"
              placeholder="Chevening / FCDO"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="deadline" className={labelClass}>
            Deadline
          </label>
          <input
            id="deadline"
            name="deadline"
            type="date"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="applicationUrl" className={labelClass}>
            Application link
          </label>
          <input
            id="applicationUrl"
            name="applicationUrl"
            type="url"
            placeholder="https://…"
            className={inputClass}
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <SubmitButton pendingLabel="Saving…">Save opportunity</SubmitButton>
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-wide text-muted-ink hover:text-ink"
          >
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
