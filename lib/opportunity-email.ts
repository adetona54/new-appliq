import { formatDate } from "@/lib/format";
import { planReminders, reminderLabel } from "@/lib/reminders";
import { sendEmail, escapeHtml, escapeAttr, type SendResult } from "@/lib/email";

// Instant confirmation email sent the moment an opportunity is added. Reassures
// the user it's tracked and — when a deadline is set — tells them exactly when
// the 7d/3d/morning-of reminders will land. Never throws (see lib/email).

export type OpportunityAddedEmailInput = {
  to: string;
  recipientName: string;
  opportunityTitle: string;
  organization: string | null;
  deadline: Date | null;
  opportunityUrl: string;
  now?: Date;
};

function reminderScheduleLines(deadline: Date | null, now?: Date): string[] {
  if (!deadline) return [];
  const planned = planReminders(deadline, now);
  if (planned.length === 0) return [];
  return planned.map(
    (p) => `${reminderLabel(p.offsetDays)} — ${formatDate(p.scheduledFor)}`,
  );
}

function renderText(input: OpportunityAddedEmailInput): string {
  const lines = [
    `Congratulations — "${input.opportunityTitle}" is now on your Appliq pipeline. 🎉`,
    "",
  ];
  if (input.deadline) {
    lines.push(`Deadline: ${formatDate(input.deadline)}`);
    const schedule = reminderScheduleLines(input.deadline, input.now);
    if (schedule.length > 0) {
      lines.push("We'll remind you:");
      for (const s of schedule) lines.push(`  • ${s}`);
    }
    lines.push("");
  } else {
    lines.push(
      "Add a deadline and we'll remind you 7 days out, 3 days out, and the morning of — never an 11pm panic.",
      "",
    );
  }
  lines.push("Next: build the document checklist so nothing's missing.");
  lines.push(`Open it: ${input.opportunityUrl}`);
  lines.push("");
  lines.push("— Appliq");
  return lines.join("\n");
}

function renderHtml(input: OpportunityAddedEmailInput): string {
  const schedule = reminderScheduleLines(input.deadline, input.now);
  const scheduleBlock =
    input.deadline && schedule.length > 0
      ? `<div style="margin:20px 0 0;">
           <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:rgba(18,19,15,0.45);margin-bottom:8px;">We'll remind you</div>
           ${schedule
             .map(
               (s) =>
                 `<div style="font-size:15px;color:#12130f;padding:4px 0;">· ${escapeHtml(
                   s,
                 )}</div>`,
             )
             .join("")}
         </div>`
      : `<div style="margin:20px 0 0;font-size:15px;color:rgba(18,19,15,0.7);">Add a deadline and we'll remind you <strong>7 days out</strong>, <strong>3 days out</strong>, and the <strong>morning of</strong>.</div>`;

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4efe6;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe6;padding:40px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:18px;overflow:hidden;border:1.5px solid rgba(18,19,15,0.08);">
          <tr><td style="height:6px;background:#c6f04f;"></td></tr>
          <tr><td style="padding:32px 36px 0;">
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#5a7d3a;font-weight:600;">
              ✦ Added to your pipeline
            </div>
            <h1 style="margin:10px 0 0;font-size:26px;line-height:1.2;color:#12130f;">
              Congratulations — you're tracking<br/><em>${escapeHtml(input.opportunityTitle)}</em>.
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
              Hi ${escapeHtml(input.recipientName)}, nice — one more opportunity you
              won't let slip.${
                input.deadline
                  ? ` Deadline <strong style="color:#12130f;">${escapeHtml(
                      formatDate(input.deadline),
                    )}</strong>.`
                  : ""
              }
            </div>
            ${scheduleBlock}
          </td></tr>
          <tr><td style="padding:28px 36px 36px;">
            <a href="${escapeAttr(input.opportunityUrl)}" style="display:inline-block;background:#c6f04f;color:#12130f;font-family:-apple-system,sans-serif;font-weight:600;font-size:15px;text-decoration:none;padding:12px 24px;border-radius:999px;">
              Build the checklist →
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

export async function sendOpportunityAddedEmail(
  input: OpportunityAddedEmailInput,
): Promise<SendResult> {
  return sendEmail({
    to: input.to,
    subject: `🎉 You're tracking ${input.opportunityTitle}`,
    html: renderHtml(input),
    text: renderText(input),
  });
}
