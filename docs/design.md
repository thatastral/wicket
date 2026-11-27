# Wicket: design brief and tokens

Design canvas (private Claude Design artifact): https://claude.ai/artifact/HAHwRpXS4KAHogSd1P6qUj

Status: first pass for review. No frontend code has been written yet.

## Concept

An illustrated, slightly eccentric vintage office run by **the Keeper**, a fussy, theatrical, kind old gatekeeper obsessed with stamps, ledgers and proper procedure. He is the agent. The feel is point-and-click: flat painterly layers, grain, warm lamplight pools against deep green shadow. The scene sets the mood; **cream paper carries the task**. Anything you read or write sits on paper. Anything you press is lamp-gold or oxblood.

The Keeper (original character): elderly, bald with white side tufts, green celluloid eyeshade visor, round brass spectacles, bushy cream brows, a walrus moustache, aubergine waistcoat with brass buttons, cream shirt, oxblood bow tie. Built as one 300x320 SVG group so the frontend can swap brows, eyes and arms for expressions (neutral, leaning in, reading, stamp raised, pleased, apologetic, cupping ear).

References were used for mood only: night alley door with neon and fog (Door), gouache hands on paper (notepad), noir desk top-down (recipient desk), tall green-lit office with a hanging lamp (Keeper's office). No characters, text or compositions were copied.

## Patterns borrowed (Mobbin research)

- Question card under the recorder (Contra "video intro" application step): used for the Challenge slip.
- Big anchored record pill with "Recording · Transcribing" status (Voicenotes, Plane AI): record bar under the notepad, mobile bottom dock.
- One timed question with a typed answer (Duolingo): the single challenge with "Type instead".
- Filter pills plus a list that opens a detail page (AirOps, Quo, Expensify): Inbox tray filters, row to Review page, inline decide actions.

## Palette

| Token | Hex | Use |
|---|---|---|
| night-950 | #0E1A17 | alley, page background |
| shadow-900 | #12302B | office wall |
| shadow-700 | #1D4239 | lit wall, page gradients |
| green-600 | #2F5A4C | success chips, visor, "Connected" |
| green-400 | #5E8C72 | light shaft, visor |
| fog-200 | #9FC2B4 | fog, "delivered" text on dark |
| lamp-300 | #F2C46D | primary button on dark, active pills, lamp glow |
| brass-500 | #B98A3E | fittings (decoration only) |
| brass-700 | #7A5418 | brass text on paper |
| oxblood-600 | #8E2F2A | primary button on paper, links on paper |
| oxblood-500 | #A63D33 | stamp ink, live microphone |
| aubergine-700 | #4A2A3D | waistcoat, "Declined", challenge header, NOT TODAY stamp |
| paper-50 | #F4EBD6 | cards, text on dark |
| paper-100 | #E9DCBC | slips, insets |
| paper-300 | #CFC2A2 | ruled lines |
| ink-900 | #2A211A | text on paper |
| ink-600 | #5C5040 | secondary text on paper |
| desk | #7A3328 to #4E1F1A | desk wood gradient |
| neon | #FF7A5C | Door neon tube and its glow only |

Approximate contrast: ink-900 on paper-50 13:1; paper-50 on shadow-900 12:1; ink on lamp-300 11:1; paper-50 on oxblood-600 7:1; ink-600 on paper-50 6.5:1. Brass-500 never carries text.

Hover / pressed: lamp #F7D892 / #E2B060; oxblood #A63D33 / #6E201C. Focus ring: 3px outline, 3px offset, paper-50 on lamp buttons, lamp-300 elsewhere on dark, green-600 on paper.

## Type

- **Gloock** (display serif): headings and anything the Keeper says.
- **Courier Prime** (typewriter): paper content: transcripts, ledger fields, case numbers, stamp labels, small uppercase labels (+0.16em tracking).
- **Instrument Sans**: every control, label and helper. Never set a button in the typewriter face.

| Style | Size / line height |
|---|---|
| display-xl | 56 / 1.02 |
| display-l | 42 / 1.1 |
| display-m | 30 / 1.25 |
| title | 22 / 1.3 |
| paper (ruled) | 18 / 32px |
| body-l | 18 / 1.55 |
| body | 16 / 1.5 |
| ui | 14 to 17, weight 600 to 700 |
| label | 12 to 14, uppercase, +0.16em |

## Spacing, radii, elevation

- Space: 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64.
- Radius: paper 2, input 6, card 10, monitor bezel 22, pill 999.
- Paper shadow: `0 2px 0 #D9C9A3, 0 24px 48px rgba(0,0,0,.45)`; stacked sheets add `0 4px 0 #CDBD95`.
- Tilt: notepad -0.6deg, slip +1deg, notice +1.5deg. No tilt on mobile.
- Touch targets at least 44px. Record button 72px desktop, 76px mobile.

## Components

- Buttons: lamp (on dark), oxblood (on paper), outline, text link, disabled (always paired with a reason).
- Fields: slip field (underline, Courier Prime value), boxed field; focus and error states; error text in oxblood with a plain fix.
- Chips: New (lamp fill), Replied (green fill), Deferred (brass outline), Declined (aubergine fill), Didn't pass (oxblood dashed outline), Connected, Waiting for you (pulsing dot), Not set up. Chips differ by fill vs outline and lightness, never hue alone.
- Record control: idle (oxblood, mic), listening (oxblood-500, stop square, pulse ring, 12-bar level meter, timer), processing (ink-600, spinner).
- Paper: notepad (ruled every 32px, red margin at 60%), visitor's slip (perforated top edge), challenge slip (aubergine header band), receipt, manila case folder with tab, index cards with a coloured top border per criteria type.
- Stamps: SURFACED (round, oxblood), NOT TODAY / KEPT ON FILE (rectangular, aubergine), RECEIVED (small rubber mark). Dry-ink texture from SVG feTurbulence composited "in". Every stamp has an aria-label.

## Scene layers

Each scene is one full-bleed SVG (viewBox 1440x900, `preserveAspectRatio="xMidYMid slice"`) behind a centred HTML layout (max-width 1360). Anything that must line up with UI (door, nameplate, desk hotspots) lives in its own fixed-aspect SVG inside the layout, so the background can crop on mobile without breaking alignment.

Door: 0 wall gradient + brick pattern; 1 lamp and neon radial pools; 2 cables and posters (LOST: ONE INBOX, KNOCK ONCE, FILED); 3 pavement with reflections; 4 door (frame, two leaves, glowing panes, the wicket hatch with two glints, knocker); 5 HTML brass nameplate; 6 fog ellipses with blur; 7 grain.

Office: 0 wall gradient, diagonal light shaft, arch window; 1 filing cabinets, pigeonholes; 2 hanging lamp + warm pool; 3 the Keeper; 4 desk (top band + front panel); 5 props (paper stacks, rubber stamp and ink pad); 6 HTML paper UI; 7 grain.

Recipient desk (top-down, 4:3, viewBox 800x600): wood with grain strokes, lamp pool, lamp (shade, brass ring, arm), monitor (channels), coffee, open notebook (rules), paper stack (didn't pass), wire inbox tray (review pile). Hotspots are real buttons positioned in percentages over the fixed-aspect desk.

## Motion (motion-system tokens)

Project mode Expressive; door and stamp are Dramatic. Durations XS 75, S 150, N 250, SL 400, XL 600 ms.

| Moment | Category, job | Mode | Duration | Easing / spring | Reduced motion |
|---|---|---|---|---|---|
| Door opening | Entry/route, Orientation + Character | Dramatic | knocks 3xS, leaves XL, office SL | ease-out-quart, ease-in-out-quint, ease-out-quint | one opacity crossfade at S |
| Stamp thunk | State, Feedback + Character | Dramatic | SL | keyframes scale [1.4, .94, 1.03, 1] at [0, .55, .8, 1], ease-out-quint | fade at S |
| Papers sliding | Entry, Orientation | Expressive | SL | ease-out-quart, 60ms stagger first view only | opacity S |
| Challenge slip | Entry, Attention | Expressive | SL | spring-expressive | opacity S |
| Keeper speech card | Entry, Orientation | Expressive | N | spring-expressive | opacity S |
| Record button | Interaction + State, Feedback | Expressive | press XS, state S | ease-out-quad / ease-out-cubic | static ring + label |
| Level meter | State, Feedback | Subtle | XS | ease-out-quad | kept, smoothed |
| Transcript words | State, Feedback | Subtle | XS / S | ease-out-cubic | same |
| Lamp / neon flicker | Persistent, Character | Subtle | 180ms dips every 8 to 14s | ease-none | off |
| Fog drift | Persistent, Character | Subtle | 20s loop | ease-in-out-cubic | off |
| Hotspot tags | Interaction, Feedback | Expressive | XS in, S out | ease-out-quad | glow only |
| Inbox filter / rows | Layout, Orientation | Subtle | N | ease-in-out-cubic, no stagger | instant |
| Copy link | State, Feedback | Subtle | S | ease-out-cubic | same |

A "Still the scene" toggle in the top bar pauses flicker and fog (they run longer than 5s). Reading surfaces (fields, transcript, review body, thread) never move.

## Voice and copy

Short, warm, a bit eccentric. The Keeper speaks in Gloock speech cards; the product speaks plainly in UI text. Honesty rules: passing earns "a look, not a promised reply"; nothing is ever "deleted", it is "kept on file"; the Keeper's verdict is labelled as an agent's judgement; links visitors mention are shown as "not opened by the Keeper".

## Screens on the canvas

Visitor (desktop 1440): 1 The Door; 2 The Office: speaking (interactive record states + typed toggle); 3 The Challenge; 4 Deliberation; 5a Result: surfaced; 5b Result: not through; 5c Voice failed fallback (plus transcriber-down variant).
Visitor (mobile 390): screens 1 to 5 on one artboard.
Recipient: 6 Office onboarding (top-down desk, criteria cards); 7 Connect channels (email, Telegram deep link, Pushover); 8 Publish (copy link, nameplate preview); 9 Inbox tray (interactive filters, "Didn't pass" pile); 10 Review page (verdict, summary, extracted fields, challenge Q&A, transcript, thread, Respond / Defer / Decline, delivery status).
System: design-system sheet, motion notes.

## Open questions

- Telegram bot handle `@WicketKeeperBot` and the start-code format `K7Q2-9XPM` are placeholders.
- Re-submission cooldown after "Not through" is shown as `[COOLDOWN]`; the PRD only says to rate-limit.
- Whether "Didn't pass" cases can be promoted into the review pile by the recipient (the design suggests yes).
- Sample people, emails and the domain `wicket.fly.dev` are made up for the mockups.
- Fonts (Gloock, Courier Prime, Instrument Sans) are Google Fonts picks; swap if a brand face is wanted.
