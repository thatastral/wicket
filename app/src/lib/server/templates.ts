import "server-only";
import type { Recipient, Submission } from "./db";

/**
 * Wicket's emails. Written for busy, senior people: one idea per email, one button,
 * no raw links, nothing that looks like a newsletter. System fonts render cleanly in
 * every client; the only colour is a thin brass rule and the button.
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const INK = "#16130f";
const MUTED = "#6b665e";
const RULE = "#e7e2d8";
const BRASS = "#a5803e";

/** Hidden preview text: what the inbox shows next to the subject. */
const preheader = (t: string) =>
  `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(t)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>`;

function shell(opts: { preview: string; body: string; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#ffffff">
${preheader(opts.preview)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td align="center" style="padding:40px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;font-family:${FONT};color:${INK}">
<tr><td style="padding-bottom:28px;border-bottom:1px solid ${RULE}">
<span style="font-size:12px;font-weight:600;letter-spacing:.22em;color:${INK}">WICKET</span>
</td></tr>
<tr><td style="padding-top:28px">${opts.body}</td></tr>
<tr><td style="padding-top:36px;border-top:1px solid ${RULE};font-size:12px;line-height:18px;color:${MUTED}">${opts.footer}</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 4px"><tr><td style="background:${INK};border-radius:6px">
<a href="${esc(href)}" style="display:inline-block;padding:13px 22px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${esc(label)}</a>
</td></tr></table>`;

const para = (t: string, size = 16) =>
  `<p style="margin:0 0 16px;font-size:${size}px;line-height:${Math.round(size * 1.55)}px;color:${INK}">${esc(t)}</p>`;

const quoteBlock = (q: string, who: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 24px"><tr>
<td style="border-left:2px solid ${BRASS};padding:2px 0 2px 16px">
<p style="margin:0;font-size:19px;line-height:28px;color:${INK}">&ldquo;${esc(q)}&rdquo;</p>
<p style="margin:8px 0 0;font-size:13px;color:${MUTED}">${esc(who)}</p>
</td></tr></table>`;

const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? n;
const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Only show a quote the visitor really said. Gemini picks it; we check it. */
function verifiedQuote(s: Submission) {
  const q = s.verdict?.quote?.trim().replace(/^["“']|["”']$/g, "");
  if (!q) return null;
  const said = norm(`${s.transcript ?? ""} ${s.challenge_answer ?? ""}`);
  return said.includes(norm(q)) ? q : null;
}

/** "sam@gmail.com" → "s••@gmail.com". Addresses stay private until both sides have spoken. */
export function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return "hidden";
  return `${user.slice(0, 1)}${"•".repeat(Math.min(Math.max(user.length - 1, 2), 6))}@${domain}`;
}

// The owner: a case got through ---------------------------------------------------

export function notificationEmail(r: Recipient, s: Submission, link: string) {
  const who = s.visitor_name;
  const quote = verifiedQuote(s);
  const headline = s.verdict?.headline?.trim() || `${firstName(who)} made a case worth your time`;
  const subject = `${s.urgency === "high" ? "Time-sensitive · " : ""}${headline}`;
  const reasons = (s.verdict?.reasons ?? []).slice(0, 3);
  const preview = s.summary ?? `${who} passed the Keeper.`;

  const text = [
    `${who} passed the Keeper.`,
    "",
    quote ? `"${quote}"` : "",
    quote ? "" : "",
    s.summary ?? "",
    "",
    reasons.length ? `Why it got through:\n${reasons.map((x) => `- ${x}`).join("\n")}` : "",
    "",
    `Open the case: ${link}`,
    "",
    "Replies go through Wicket. Your email address stays private.",
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");

  const html = shell({
    preview,
    body: `
<p style="margin:0 0 6px;font-size:13px;color:${MUTED}">${s.urgency === "high" ? "Time-sensitive · " : ""}Passed the Keeper</p>
<h1 style="margin:0 0 24px;font-size:24px;line-height:31px;font-weight:600;color:${INK}">${esc(who)}</h1>
${quote ? quoteBlock(quote, `${who}, in their own words`) : ""}
${para(s.summary ?? "")}
${reasons.length ? `<p style="margin:20px 0 8px;font-size:13px;color:${MUTED}">Why it got through</p>
<table role="presentation" cellpadding="0" cellspacing="0">${reasons
      .map((x) => `<tr><td style="padding:0 0 6px;font-size:14px;line-height:21px;color:${INK}">&middot;&nbsp; ${esc(x)}</td></tr>`)
      .join("")}</table>` : ""}
${button(link, "Open the case")}`,
    footer: `Replies go through Wicket, so your email address stays private.<br>You have a door at Wicket, and the Keeper only writes when a case passes your rules.`,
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
<p style="margin:0 0 6px;font-size:13px;color:${MUTED}">New reply</p>
<h1 style="margin:0 0 20px;font-size:22px;line-height:29px;font-weight:600;color:${INK}">${esc(s.visitor_name)}</h1>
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
<h1 style="margin:0 0 20px;font-size:22px;line-height:29px;font-weight:600;color:${INK}">Your case is with ${esc(r.display_name)}</h1>
${para(`Hello ${firstName(s.visitor_name)}, your case passed the Keeper and is now on ${r.display_name}'s desk.`)}
${para("A reply isn't guaranteed. If one comes, it arrives in this thread, and you can answer by replying here.", 15)}
${s.summary ? `<p style="margin:20px 0 6px;font-size:13px;color:${MUTED}">As filed</p>${para(s.summary, 15)}` : ""}`,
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
<p style="margin:0 0 20px;font-size:16px;line-height:25px;color:${INK};white-space:pre-wrap">${esc(body)}</p>
<p style="margin:0;font-size:15px;color:${INK}">${esc(r.display_name)}</p>`,
    footer: `Sent through Wicket. Reply to this email to answer ${esc(r.display_name)}.`,
  });
  return { subject, text, html };
}

// The owner: their office key ---------------------------------------------------------

export function officeKeyEmail(name: string, officeLink: string) {
  const subject = "Your Wicket office";
  const text = `Welcome, ${firstName(name)}.\n\nThis link opens your office on any device. Keep it to yourself:\n${officeLink}`;
  const html = shell({
    preview: "The key to your office. Keep it to yourself.",
    body: `
<h1 style="margin:0 0 20px;font-size:22px;line-height:29px;font-weight:600;color:${INK}">Welcome, ${esc(firstName(name))}</h1>
${para("This button opens your office on any device: your rules, your door, and every case the Keeper passes to you.")}
${button(officeLink, "Open your office")}
<p style="margin:16px 0 0;font-size:13px;line-height:19px;color:${MUTED}">It works like a key. Don't forward this email.</p>`,
    footer: `Sent by the Keeper at Wicket.`,
  });
  return { subject, text, html };
}
