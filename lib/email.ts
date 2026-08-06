import { Resend } from "resend";

// Shared email plumbing for every transactional message Appliq sends (deadline
// reminders, opportunity confirmations, …). Centralizes the Resend client, the
// sender identity, the sandbox recipient override, and error handling so each
// message type only has to render its own subject/html/text.

const FROM = process.env.REMINDER_FROM_EMAIL || "Appliq <onboarding@resend.dev>";

// DEV-ONLY: with an unverified Resend domain the sandbox only delivers to the
// account owner. Set REMINDER_TEST_RECIPIENT to route every email to one inbox
// for testing. Leave unset in production so mail goes to each user's address.
const TEST_RECIPIENT = process.env.REMINDER_TEST_RECIPIENT?.trim();

export type SendResult = { ok: boolean; error?: string };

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

  const recipient = TEST_RECIPIENT || opts.to;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: FROM,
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
