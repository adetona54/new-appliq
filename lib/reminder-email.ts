import { formatDate } from "@/lib/format";
import { daysUntil, getUrgency, type Urgency } from "@/lib/urgency";
import { sendEmail, escapeHtml, escapeAttr, type SendResult } from "@/lib/email";

// Pillar 3 — the EMAIL channel. Renders and sends a single deadline reminder.
// Never throws (see lib/email): a mail failure comes back as { ok: false } so
// the dispatcher can mark the reminder FAILED without losing the rest of the batch.

export type ReminderEmailInput = {
  to: string;
  recipientName: string;
  opportunityTitle: string;
  organization: string | null;
  deadline: Date;
  applicationUrl: string | null;
  /** Labels of materials not yet READY — the "here's what's left" nudge. */
  outstandingMaterials: string[];
  /** Absolute link back to the opportunity in the app. */
  opportunityUrl: string;
  now?: Date;
};

const URGENCY_COLOR: Record<Urgency, string> = {
  hot: "#e5484d",
  warm: "#d9a400",
  cool: "#5a7d3a",
};

export function countdownPhrase(days: number): string {
  if (days < 0) return `overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
  if (days === 0) return "due today";
  if (days === 1) return "due tomorrow";
  return `due in ${days} days`;
}

/**
 * Subject line. Must agree with countdownPhrase() — the body is rendered from
 * that, and a subject reading "due today" above a body reading "overdue by 11
 * days" is worse than either alone.
 *
 * The dispatcher cancels overdue reminders before they reach here
 * (isReminderStale), so the negative branch should be unreachable in practice —
 * it exists so that if one ever does slip through, it tells the truth.
 */
export function subjectLine(title: string, days: number): string {
  if (days < 0) return `⏰ ${title} — ${countdownPhrase(days)}`;
  if (days === 0) return `⏰ ${title} — due today`;
  if (days === 1) return `⏰ ${title} — due tomorrow`;
  return `⏰ ${title} — ${days} days left`;
}

function renderText(input: ReminderEmailInput, days: number): string {
  const lines = [
    `${input.opportunityTitle} is ${countdownPhrase(days)}.`,
    input.organization ? `Organization: ${input.organization}` : "",
    `Deadline: ${formatDate(input.deadline)}`,
    "",
  ];
  if (input.outstandingMaterials.length > 0) {
    lines.push("Still to finish:");
    for (const m of input.outstandingMaterials) lines.push(`  • ${m}`);
    lines.push("");
  } else {
    lines.push("Every document is ready — just submit. ✓");
    lines.push("");
  }
  lines.push(`Open it: ${input.opportunityUrl}`);
  lines.push("");
  lines.push("— Appliq");
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

function renderHtml(input: ReminderEmailInput, days: number): string {
  const urgency = getUrgency(input.deadline, input.now) ?? "cool";
  const accent = URGENCY_COLOR[urgency];
  const materials =
    input.outstandingMaterials.length > 0
      ? `<div style="margin:20px 0 0;">
           <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:rgba(18,19,15,0.45);margin-bottom:8px;">Still to finish</div>
           ${input.outstandingMaterials
             .map(
               (m) =>
                 `<div style="font-size:15px;color:#12130f;padding:4px 0;">· ${escapeHtml(
                   m,
                 )}</div>`,
             )
             .join("")}
         </div>`
      : `<div style="margin:20px 0 0;font-size:15px;color:#5a7d3a;font-weight:600;">✓ Every document is ready — just submit.</div>`;

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4efe6;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe6;padding:40px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:18px;overflow:hidden;border:1.5px solid rgba(18,19,15,0.08);">
          <tr><td style="height:6px;background:${accent};"></td></tr>
          <tr><td style="padding:32px 36px 0;">
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${accent};font-weight:600;">
              ${escapeHtml(countdownPhrase(days))}
            </div>
            <h1 style="margin:10px 0 0;font-size:26px;line-height:1.2;color:#12130f;">
              ${escapeHtml(input.opportunityTitle)}
            </h1>
            ${
              input.organization
                ? `<div style="margin:6px 0 0;font-family:-apple-system,sans-serif;font-size:14px;color:rgba(18,19,15,0.55);">${escapeHtml(
                    input.organization,
                  )}</div>`
                : ""
            }
          </td></tr>
          <tr><td style="padding:16px 36px 0;font-family:-apple-system,sans-serif;">
            <div style="font-size:15px;color:rgba(18,19,15,0.7);">
              Hi ${escapeHtml(input.recipientName)}, this is your ${escapeHtml(
    countdownPhrase(days),
  )} nudge — deadline <strong style="color:#12130f;">${escapeHtml(
    formatDate(input.deadline),
  )}</strong>.
            </div>
            ${materials}
          </td></tr>
          <tr><td style="padding:28px 36px 36px;">
            <a href="${escapeAttr(input.opportunityUrl)}" style="display:inline-block;background:#c6f04f;color:#12130f;font-family:-apple-system,sans-serif;font-weight:600;font-size:15px;text-decoration:none;padding:12px 24px;border-radius:999px;">
              Open in Appliq →
            </a>
            <div style="margin:24px 0 0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:0.06em;color:rgba(18,19,15,0.35);">
              ✦ 7 days · 3 days · morning-of — never an 11pm panic
            </div>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export async function sendReminderEmail(
  input: ReminderEmailInput,
): Promise<SendResult> {
  const days = daysUntil(input.deadline, input.now);
  return sendEmail({
    to: input.to,
    subject: subjectLine(input.opportunityTitle, days),
    html: renderHtml(input, days),
    text: renderText(input, days),
  });
}
