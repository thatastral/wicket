import "server-only";
import type { Recipient, Submission } from "./db";
import { appUrl } from "./security";

/**
 * Wicket's emails. Written for busy, senior people: one idea per email, one button,
 * no raw links, nothing that looks like a newsletter. System fonts render cleanly in
 * every client; the only colour is a thin brass rule and the button.
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const INK = "#111111";
const MUTED = "#6b6b6b";
const RULE = "#ececec";
const img = (name: string, ext = "png") => `${appUrl()}/email/${name}.${ext}`;

/** Hidden preview text: what the inbox shows next to the subject. */
const preheader = (t: string) =>
  `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(t)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>`;

/** White page, black type, the WICKET wordmark on top. The lit door in the logo is the only colour. */
function shell(opts: { preview: string; body: string; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
</head>
<body style="margin:0;padding:0;background:#ffffff">
${preheader(opts.preview)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:40px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;font-family:${FONT};color:${INK}">
<tr><td style="padding-bottom:32px"><img src="${img("logo")}" width="96" height="32" alt="WICKET" style="display:block;border:0;font-family:${FONT};font-size:20px;font-weight:700;letter-spacing:.08em;color:${INK}"></td></tr>
<tr><td>${opts.body}</td></tr>
<tr><td style="padding-top:28px;border-top:1px solid ${RULE};font-size:12px;line-height:18px;color:${MUTED}">${opts.footer}</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 32px"><tr><td style="background:${INK};border-radius:6px">
<a href="${esc(href)}" style="display:inline-block;padding:13px 24px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${esc(label)}</a>
</td></tr></table>`;

const para = (t: string, size = 16) =>
  `<p style="margin:0 0 16px;font-size:${size}px;line-height:${Math.round(size * 1.55)}px;color:${INK}">${esc(t)}</p>`;

const kicker = (t: string) => `<p style="margin:0 0 6px;font-size:13px;line-height:18px;color:${MUTED}">${esc(t)}</p>`;

const title = (t: string, size = 26) =>
  `<h1 style="margin:0 0 20px;font-family:${FONT};font-size:${size}px;line-height:${Math.round(size * 1.25)}px;font-weight:600;color:${INK}">${esc(t)}</h1>`;

const label = (t: string) => `<p style="margin:24px 0 8px;font-size:13px;color:${MUTED}">${esc(t)}</p>`;

const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? n;

/** "sam@gmail.com" → "s••@gmail.com". Addresses stay private until both sides have spoken. */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return "hidden";
  return `${user.slice(0, 1)}${"•".repeat(Math.min(Math.max(user.length - 1, 2), 6))}@${domain}`;
}

// The owner: a case got through ---------------------------------------------------

export function notificationEmail(r: Recipient, s: Submission, link: string) {
  const who = s.visitor_name;
  const headline = s.verdict?.headline?.trim() || `${firstName(who)} made a case worth your time`;
  const subject = `${s.urgency === "high" ? "Time-sensitive · " : ""}${headline}`;
  const reasons = (s.verdict?.reasons ?? []).slice(0, 3);

  const text = [
    `${who} passed the Keeper.`,
    "",
    s.summary ?? "",
    "",
    reasons.length ? `Why it got through:\n${reasons.map((x) => `- ${x}`).join("\n")}` : "",
    "",
    `Open the case: ${link}`,
    "",
    "Replies go through Wicket. Your email address stays private.",
  ].join("\n");

  const html = shell({
    preview: s.summary ?? `${who} passed the Keeper.`,
    body: `
${kicker(s.urgency === "high" ? "Time-sensitive · Passed the Keeper" : "Passed the Keeper")}${title(who)}
${para(s.summary ?? "")}
${reasons.length ? `${label("Why it got through")}
<table role="presentation" cellpadding="0" cellspacing="0">${reasons
      .map((x) => `<tr><td style="vertical-align:top;padding:0 10px 8px 0;font-size:14px;line-height:21px;color:${INK}">&ndash;</td><td style="padding:0 0 8px;font-size:14px;line-height:21px;color:${INK}">${esc(x)}</td></tr>`)
      .join("")}</table>` : ""}
${s.proof_url ? `${label("Proof they gave")}<p style="margin:0 0 8px;font-size:15px;line-height:22px"><a href="${esc(s.proof_url)}" style="color:${INK}">${esc(s.proof_url.replace(/^https?:\/\//, "").slice(0, 80))}</a></p><p style="margin:0;font-size:12px;color:${MUTED}">Not opened by the Keeper. Check it before you click.</p>` : ""}
${button(link, "Open the case")}`,
    footer: `The Keeper only writes when a case passes your rules. Replies go through Wicket, so your email address stays private.`,
  });
  return { subject, text, html };
}

// The owner: the visitor wrote back -------------------------------------------------

export function relayEmail(r: Recipient, s: Submission, body: string, link: string, shared: boolean) {
  const subject = `Re: ${s.verdict?.headline?.trim() || `${s.visitor_name}'s case`}`;
  const excerpt = body.slice(0, 1200);
  const text = [
    `${s.visitor_name} replied:`,
    "",
    excerpt,
    "",
    `Open the case: ${link}`,
    shared ? `\nYou've both replied, so here is their address: ${s.visitor_email}` : "",
  ].join("\n");
  const html = shell({
    preview: excerpt.slice(0, 120),
    body: `
${kicker("New reply")}${title(s.visitor_name, 24)}
<p style="margin:0 0 16px;font-size:16px;line-height:25px;color:${INK};white-space:pre-wrap">${esc(excerpt)}</p>
${shared ? `<p style="margin:16px 0 0;font-size:14px;line-height:21px;color:${MUTED}">You've both replied, so their address is now on the case: <span style="color:${INK}">${esc(s.visitor_email)}</span></p>` : ""}
${button(link, "Open the case")}`,
    footer: `Answer from the case and Wicket delivers it. Your email address stays private.`,
  });
  return { subject, text, html };
}

// The visitor ------------------------------------------------------------------------

const tips = (items: string[] | undefined) =>
  items && items.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0">${items
        .map((x) => `<tr><td style="vertical-align:top;padding:0 10px 8px 0;font-size:15px;line-height:22px;color:${INK}">&ndash;</td><td style="padding:0 0 8px;font-size:15px;line-height:22px;color:${INK}">${esc(x)}</td></tr>`)
        .join("")}</table>`
    : "";

/** Access granted: what happens now, in plain words. */
export function visitorConfirmationEmail(r: Recipient, s: Submission) {
  const subject = `Access granted: your case is with ${r.display_name}`;
  const fb = s.verdict?.feedback;
  const text = [
    `Hello ${firstName(s.visitor_name)},`,
    "",
    `Your case passed the Keeper and is now with ${r.display_name}. They've been notified.`,
    fb ? `\n${fb}` : "",
    "",
    "What happens next: if they answer, it arrives in this thread, and you can reply here directly. A reading is promised; a reply isn't.",
    s.verdict?.improve?.length ? `\nFor the conversation ahead:\n${s.verdict.improve.map((x) => `- ${x}`).join("\n")}` : "",
    "",
    "As filed:",
    s.summary ?? "",
  ].join("\n");
  const html = shell({
    preview: `Your case passed the Keeper and is now with ${r.display_name}.`,
    body: `
${kicker("Access granted")}${title(`Your case is with ${r.display_name}`, 24)}
${para(`Hello ${firstName(s.visitor_name)}, the Keeper stamped your case and placed it on ${r.display_name}'s desk. They've been notified.`)}
${fb ? para(fb, 15) : ""}
${label("What happens next")}${para("If they answer, it arrives in this thread, and you can reply here directly. A reading is promised; a reply isn't.", 15)}
${s.verdict?.improve?.length ? `${label("For the conversation ahead")}${tips(s.verdict.improve)}` : ""}
${s.summary ? `${label("As filed")}${para(s.summary, 15)}` : ""}<div style="height:20px">&nbsp;</div>`,
    footer: `Sent by the Keeper at Wicket on behalf of ${esc(r.display_name)}. Addresses on both sides stay private.`,
  });
  return { subject, text, html };
}

/** Not today: why, what would make a stronger case, and a way back to the door. */
export function visitorDeclinedEmail(r: Recipient, s: Submission) {
  const subject = `Not today: the Keeper's notes on your case for ${r.display_name}`;
  const door = `${appUrl()}/w/${r.slug}`;
  const fb = s.verdict?.feedback ?? "Your case didn't meet the rules this door is kept by.";
  const text = [
    `Hello ${firstName(s.visitor_name)},`,
    "",
    `The Keeper read your case for ${r.display_name} and it didn't get through this time.`,
    "",
    `Why: ${fb}`,
    s.verdict?.improve?.length ? `\nTo make a stronger case:\n${s.verdict.improve.map((x) => `- ${x}`).join("\n")}` : "",
    "",
    `Knock again when you're ready: ${door}`,
  ].join("\n");
  const html = shell({
    preview: "Why it didn't get through, and how to make a stronger case.",
    body: `
${kicker("Not today")}${title("The Keeper's notes on your case", 24)}
${para(`Hello ${firstName(s.visitor_name)}, the Keeper read your case for ${r.display_name} and it didn't get through this time. It's kept on file, not thrown away.`)}
${label("Why")}${para(fb, 15)}
${s.verdict?.improve?.length ? `${label("To make a stronger case")}${tips(s.verdict.improve)}` : ""}
${button(door, "Knock again")}`,
    footer: `Sent by the Keeper at Wicket on behalf of ${esc(r.display_name)}. Your address stays private.`,
  });
  return { subject, text, html };
}

export function replyEmailBody(r: Recipient, s: Submission, body: string) {
  const subject = `${r.display_name} replied`;
  const text = `${body}\n\n${r.display_name}, via Wicket. Reply to this email to answer.`;
  const html = shell({
    preview: body.slice(0, 120),
    body: `
${kicker(`${r.display_name} wrote back`)}<div style="height:8px;line-height:8px">&nbsp;</div>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;color:${INK};white-space:pre-wrap">${esc(body)}</p>
<p style="margin:0 0 28px;font-size:16px;font-weight:600;color:${INK}">${esc(r.display_name)}</p>`,
    footer: `Sent through Wicket. Reply to this email to answer ${esc(r.display_name)}.`,
  });
  return { subject, text, html };
}

// The owner: their office key ---------------------------------------------------------

export function officeKeyEmail(name: string, officeLink: string) {
  const subject = "The key to your Wicket office";
  const text = `Welcome, ${firstName(name)}.\n\nThis link opens your office on any device. Keep it to yourself:\n${officeLink}`;
  const html = shell({
    preview: "The key to your office. Keep it to yourself.",
    body: `
${kicker("Your door is open")}${title(`Welcome, ${firstName(name)}`, 24)}
${para("This opens your office on any device: your rules, your door, and every case the Keeper passes to you.")}
${button(officeLink, "Open your office")}
<p style="margin:-12px 0 28px;font-size:13px;line-height:19px;color:${MUTED}">It works like a key. Don't forward this email.</p>`,
    footer: `Sent by the Keeper at Wicket.`,
  });
  return { subject, text, html };
}
