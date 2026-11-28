# Standing out in Gmail

Checked live on Nov 28 in a real Gmail inbox.

## What Gmail shows today
- **Sender:** "Wicket Keeper" (inbox display name). Address `wicketkeeper@agentmail.to`.
- **Tab:** Primary.
- **Avatar:** a grey generic person. Gmail only shows a logo via BIMI or a Google Account profile photo.
- **Top of the email:** Gmail adds "Unsubscribe" because AgentMail sends a List-Unsubscribe header. Makes it read slightly like bulk mail.
- **Importance:** Gmail ignores `X-Priority` / `Importance` headers (Outlook and Apple Mail honour them). Gmail's yellow "important" marker and "high priority only" phone alerts come from Gmail's own model or the owner's filters.
- **Threading:** a visitor's email reply is relayed as "Re: <subject>", so Gmail files it inside the original case conversation (count goes to 2) instead of a new row. Telegram pings on every reply so it isn't missed.

## What we can do

| Lever | Effect | Cost / effort | Status |
|---|---|---|---|
| Gmail filter (owner imports `wicket-gmail-filter.xml` from the office) | Star, always important, never spam, pin to Primary, label "Wicket". Phone buzzes even on high-priority-only. | 1 minute per owner | Shipped |
| Telegram ping | Instant phone notification for every stamped case and reply | Owner presses Start once | Shipped |
| Subject copy by Gemini | Selling line, not "X got through" | none | Shipped |
| Google Account on wicketkeeper@agentmail.to with the Wicket mark as photo | Wicket logo instead of the grey avatar in Gmail | 10 minutes, one account | Next |
| Own domain on AgentMail (e.g. keeper@wicket.xyz) with SPF/DKIM/DMARC | Better Primary placement as volume grows; no shared-domain reputation | ~$10 domain + DNS | After the hackathon |
| BIMI + certificate (VMC/CMC) | Verified logo (and blue check with VMC) in Gmail, Apple Mail, Yahoo | Domain + DMARC enforcement + ~$1,000+/yr certificate; CMC needs the logo in use for a year | Later |
| Gmail annotations / AMP | Only render in Promotions | n/a | Not used: wrong tab |
