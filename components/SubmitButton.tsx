"use client";

import { useFormStatus } from "react-dom";

// Shared submit button that reflects the enclosing <form> action's pending
// state via useFormStatus — used for plain server-action forms (create
// opportunity, delete) where we don't need optimistic UI, just honest feedback.
export function SubmitButton({
  children,
  pendingLabel,
  className = "rounded-md bg-ink px-5 py-2.5 font-label text-xs uppercase tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-50",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? (pendingLabel ?? "Working…") : children}
    </button>
  );
}
