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
const SERIF = `Georgia,'Times New Roman',serif`;
const INK = "#16130f";
const MUTED = "#6b665e";
const PAPER = "#fbf7ee";
const RULE = "#e8dfcc";
const BRASS = "#a5803e";
const LAMP = "#F3C77A";
const img = (name: string) => `${appUrl()}/email/${name}.png`;

/** Hidden preview text: what the inbox shows next to the subject. */
const preheader = (t: string) =>
  `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(t)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>`;

/**
 * The Wicket letter: a night-dark masthead with the lit door, then a sheet of warm paper.
 * Brand lives in three images (masthead, stamp, footer mark) and one brass rule, so the
 * text stays live, readable and clean in every client.
 */
function shell(opts: { preview: string; body: string; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;padding:0;background:#efe9dc">
${preheader(opts.preview)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efe9dc"><tr><td align="center" style="padding:32px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;font-family:${FONT};color:${INK}">
<tr><td style="background:#0b0a09;border-radius:10px 10px 0 0;line-height:0">
<img src="${img("header")}" width="520" alt="WICKET · from the Keeper's desk" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:10px 10px 0 0;color:${LAMP};font-family:${SERIF};font-size:18px;line-height:24px">
</td></tr>
<tr><td style="background:${PAPER};padding:30px 30px 8px;border-left:1px solid ${RULE};border-right:1px solid ${RULE}">${opts.body}</td></tr>
<tr><td style="background:${PAPER};padding:22px 30px 26px;border:1px solid ${RULE};border-top:0;border-radius:0 0 10px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid ${RULE};padding-top:18px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:top;padding-right:12px"><img src="${img("mark")}" width="16" height="22" alt="" style="display:block;border:0"></td>
<td style="font-size:12px;line-height:18px;color:${MUTED}">${opts.footer}</td></tr></table>
</td></tr></table>
</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 22px"><tr><td style="background:${INK};border-radius:6px">
<a href="${esc(href)}" style="display:inline-block;padding:13px 24px;font-family:${FONT};font-size:15px;font-weight:600;letter-spacing:.02em;color:${LAMP};text-decoration:none">${esc(label)} &rarr;</a>
</td></tr></table>`;

const para = (t: string, size = 16) =>
  `<p style="margin:0 0 16px;font-size:${size}px;line-height:${Math.round(size * 1.55)}px;color:${INK}">${esc(t)}</p>`;

const kicker = (t: string) =>
  `<p style="margin:0 0 4px;font-family:${SERIF};font-style:italic;font-size:16px;line-height:22px;color:${BRASS}">${esc(t)}</p>`;

const title = (t: string, size = 26) =>
  `<h1 style="margin:0;font-family:${FONT};font-size:${size}px;line-height:${Math.round(size * 1.15)}px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:${INK}">${esc(t)}</h1>`;

const label = (t: string) =>
  `<p style="margin:22px 0 8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:${MUTED}">${esc(t)}</p>`;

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
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:bottom">${kicker(s.urgency === "high" ? "Time-sensitive · passed the Keeper" : "Passed the Keeper")}${title(who)}</td>
<td width="118" style="vertical-align:top;text-align:right"><img src="${img("stamp")}" width="118" height="59" alt="PASSED" style="display:inline-block;border:0;color:#9b2a20;font-weight:800"></td>
</tr></table>
<div style="height:18px;line-height:18px">&nbsp;</div>
${para(s.summary ?? "")}
${reasons.length ? `${label("Why it got through")}
<table role="presentation" cellpadding="0" cellspacing="0">${reasons
      .map((x) => `<tr><td style="vertical-align:top;padding:0 10px 8px 0;font-size:14px;line-height:21px;color:${BRASS}">&#9670;</td><td style="padding:0 0 8px;font-size:14px;line-height:21px;color:${INK}">${esc(x)}</td></tr>`)
      .join("")}</table>` : ""}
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
${kicker("A reply came through the wicket")}${title(s.visitor_name, 22)}
<div style="height:18px;line-height:18px">&nbsp;</div>
<p style="margin:0 0 16px;font-size:16px;line-height:25px;color:${INK};white-space:pre-wrap">${esc(excerpt)}</p>
${shared ? `<p style="margin:16px 0 0;font-size:14px;line-height:21px;color:${MUTED}">You've both replied, so their address is now on the case: <span style="color:${INK}">${esc(s.visitor_email)}</span></p>` : ""}
${button(link, "Open the case")}`,
    footer: `Answer from the case and Wicket delivers it. Your email address stays private.`,
  });
  return { subject, text, html };
}

// The visitor ------------------------------------------------------------------------

export function visitorConfirmationEmail(r: Recipient, s: Submission) {
  const subject = `Your case is with ${r.display_name}`;
  const text = [
    `Hello ${firstName(s.visitor_name)},`,
    "",
    `Your case passed the Keeper and is now with ${r.display_name}.`,
    "",
    "A reply isn't guaranteed. If one comes, it arrives in this thread, and you can answer by replying here.",
    "",
    "As filed:",
    s.summary ?? "",
  ].join("\n");
  const html = shell({
    preview: `Your case passed the Keeper and is now with ${r.display_name}.`,
    body: `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="vertical-align:bottom">${kicker("Your case passed the Keeper")}${title(`With ${r.display_name}`, 22)}</td>
<td width="110" style="vertical-align:top;text-align:right"><img src="${img("stamp")}" width="110" height="55" alt="PASSED" style="display:inline-block;border:0;color:#9b2a20;font-weight:800"></td>
</tr></table>
<div style="height:18px;line-height:18px">&nbsp;</div>
${para(`Hello ${firstName(s.visitor_name)}, the Keeper stamped your case and placed it on ${r.display_name}'s desk.`)}
${para("A reply isn't guaranteed. If one comes, it arrives in this thread, and you can answer by replying here.", 15)}
${s.summary ? `${label("As filed")}${para(s.summary, 15)}` : ""}`,
    footer: `Sent by the Keeper at Wicket on behalf of ${esc(r.display_name)}. Addresses on both sides stay private.`,
  });
  return { subject, text, html };
}

export function replyEmailBody(r: Recipient, s: Submission, body: string) {
  const subject = `${r.display_name} replied`;
  const text = `${body}\n\n${r.display_name}, via Wicket. Reply to this email to answer.`;
  const html = shell({
    preview: body.slice(0, 120),
    body: `
${kicker(`${r.display_name} wrote back`)}
<div style="height:12px;line-height:12px">&nbsp;</div>
<p style="margin:0 0 20px;font-size:16px;line-height:25px;color:${INK};white-space:pre-wrap">${esc(body)}</p>
<p style="margin:0 0 24px;font-family:${SERIF};font-style:italic;font-size:16px;color:${INK}">${esc(r.display_name)}</p>`,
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
${kicker("Your door is open")}${title(`Welcome, ${firstName(name)}`, 22)}
<div style="height:18px;line-height:18px">&nbsp;</div>
${para("This opens your office on any device: your rules, your door, and every case the Keeper passes to you.")}
${button(officeLink, "Open your office")}
<p style="margin:0 0 20px;font-size:13px;line-height:19px;color:${MUTED}">It works like a key. Don't forward this email.</p>`,
    footer: `Sent by the Keeper at Wicket.`,
  });
  return { subject, text, html };
}
