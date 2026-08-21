import { Resend } from "resend";

// Shared email plumbing for every transactional message Appliq sends (deadline
// reminders, opportunity confirmations, …). Centralizes the Resend client, the
// sender identity, the sandbox recipient override, and error handling so each
// message type only has to render its own subject/html/text.

const FROM = () =>
  process.env.REMINDER_FROM_EMAIL || "Appliq <onboarding@resend.dev>";

export type SendResult = { ok: boolean; error?: string };

/**
 * Which address actually receives this message.
 *
 * REMINDER_TEST_RECIPIENT exists because an unverified Resend domain only
 * delivers to the account owner, so dev needs every message funnelled into one
 * inbox. That override is **ignored in production**, deliberately and loudly.
 *
 * It used to be enforced by a comment saying "leave unset in production". A
 * comment is not a guard: one copied env var would have quietly redirected
 * every student's deadline reminders to a single mailbox, and the symptom —
 * mail sending successfully, to the wrong person — is invisible from inside the
 * app. The failure mode has to be "the override stops working", never "every
 * user silently stops receiving mail".
 *
 * Env is read per call rather than at module load so the guard can be tested
 * and so a platform that injects env late still gets the right answer.
 */
export function resolveRecipient(to: string): string {
  const override = process.env.REMINDER_TEST_RECIPIENT?.trim();
  if (!override) return to;

  if (process.env.NODE_ENV === "production") {
    console.error(
      "[email] REMINDER_TEST_RECIPIENT is set in production — ignoring it. " +
        "Unset it; it is a development-only override. Delivering to the real recipient.",
    );
    return to;
  }
  return override;
}

/**
 * Sends one email via Resend. Never throws — failures come back as
 * { ok: false, error } so callers can record/skip without aborting a batch or a
 * user action. No-ops (with a warning) when RESEND_API_KEY is unset.
 */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY not set — skipping email to", opts.to);
    return { ok: false, error: "RESEND_API_KEY not set" };
  }

  const recipient = resolveRecipient(opts.to);

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: FROM(),
      to: recipient,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
    if (error) {
      const message = (error as { message?: string }).message ?? String(error);
      console.error("[email] Resend error for", recipient, "-", message);
      return { ok: false, error: message };
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[email] send threw for", recipient, "-", message);
    return { ok: false, error: message };
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function escapeAttr(s: string): string {
  return escapeHtml(s).replace(/"/g, "&quot;");
}
