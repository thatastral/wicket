import "server-only";
import type { Recipient, Submission } from "./db";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const shell = (inner: string) => `<!doctype html><html><body style="margin:0;background:#f3ecdc;font-family:Georgia,serif;color:#2a2620">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<div style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#7a6a4f">Wicket</div>
${inner}
<p style="font-size:12px;color:#7a6a4f;margin-top:32px">Sent by the Keeper of the Wicket.</p>
</div></body></html>`;

export function notificationEmail(r: Recipient, s: Submission, link: string) {
  const reasons = s.verdict?.reasons ?? [];
  const subject = `${s.urgency === "high" ? "[Time-sensitive] " : ""}${s.visitor_name} got through the wicket`;
  const text = [
    `${s.visitor_name} (${s.visitor_email}) made their case and the Keeper stamped it for your review.`,
    "",
    s.summary ?? "",
    "",
    reasons.length ? `Why it passed:\n${reasons.map((x) => `- ${x}`).join("\n")}` : "",
    "",
    `Open the case file: ${link}`,
    "",
    "Reply from the case file. Your reply goes to their email.",
  ].join("\n");
  const html = shell(`
<h1 style="font-size:24px;margin:12px 0 16px">${esc(s.visitor_name)} got through the wicket</h1>
<p style="font-size:16px;line-height:1.5">${esc(s.summary ?? "")}</p>
${reasons.length ? `<ul style="font-size:14px;line-height:1.5;color:#4a4236">${reasons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
<p style="margin:24px 0"><a href="${esc(link)}" style="background:#2f4a3a;color:#f3ecdc;padding:12px 20px;text-decoration:none;border-radius:6px;font-family:system-ui,sans-serif">Open the case file</a></p>
<p style="font-size:13px;color:#7a6a4f">Reply from the case file. Your reply goes to ${esc(s.visitor_email)}.</p>`);
  return { subject, text, html };
}

export function visitorConfirmationEmail(r: Recipient, s: Submission) {
  const subject = `Your case for ${r.display_name} is on the pile`;
  const text = [
    `Hello ${s.visitor_name},`,
    "",
    `The Keeper stamped your case and placed it on ${r.display_name}'s review pile. They've been notified.`,
    "",
    "This doesn't guarantee a reply. If they answer, it will arrive in this thread, and you can reply here directly.",
    "",
    "Your case, as the Keeper filed it:",
    s.summary ?? "",
  ].join("\n");
  const html = shell(`
<h1 style="font-size:22px;margin:12px 0 16px">Your case is on the pile</h1>
<p style="font-size:16px;line-height:1.5">Hello ${esc(s.visitor_name)}, the Keeper stamped your case and placed it on ${esc(r.display_name)}'s review pile. They've been notified.</p>
<p style="font-size:14px;line-height:1.5;color:#4a4236">This doesn't guarantee a reply. If they answer, it will arrive in this thread, and you can reply here directly.</p>
<blockquote style="border-left:3px solid #b08d57;margin:16px 0;padding:4px 12px;color:#4a4236">${esc(s.summary ?? "")}</blockquote>`);
  return { subject, text, html };
}

export function replyEmailBody(r: Recipient, s: Submission, body: string) {
  const subject = `${r.display_name} replied to your case`;
  const text = `${body}\n\n— ${r.display_name}, via Wicket. Reply to this email to answer.`;
  const html = shell(`
<p style="font-size:16px;line-height:1.6;white-space:pre-wrap">${esc(body)}</p>
<p style="font-size:14px;color:#4a4236">— ${esc(r.display_name)}, via Wicket</p>
<p style="font-size:13px;color:#7a6a4f">Reply to this email to answer.</p>`);
  return { subject, text, html };
}
