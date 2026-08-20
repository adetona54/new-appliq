import Link from "next/link";
import { NewOpportunityForm } from "@/components/NewOpportunityForm";

export default function NewOpportunityPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-16">
      <Link
        href="/"
        className="font-label text-xs uppercase tracking-widest text-muted-ink hover:text-ink"
      >
        ← All applications
      </Link>

      <h1 className="mt-6 font-display text-4xl leading-tight">
        Track a new <em>opportunity</em>.
      </h1>
      <p className="mt-2 text-sm text-muted-ink">
        The details you have now are enough — you&rsquo;ll build the document
        checklist next.
      </p>

      <div className="mt-8">
        <NewOpportunityForm />
      </div>
    </main>
  );
}
