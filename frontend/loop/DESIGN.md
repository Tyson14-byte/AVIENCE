# Loop — Design

*Promises are not proof.*

This document explains the thinking behind the site: the product concept, the narrative structure, the visual system, and the rules encoded in the demo.

---

## 1. The problem the design has to solve

Mr Rao, 72, lives alone. His daughter Priya is travelling. Dev, a neighbour, says "I'll try to drop by." Dr. Nair's clinic holds his health notes. Nobody is lying, yet nobody can say whether Mr Rao is actually okay.

That gap produces four distinct failures, and the design must make each one visible:

1. **Missed check-ins go unnoticed** — each missed call is a single data point, not a pattern.
2. **Promises are mistaken for proof** — "I'll try" and silence look like help.
3. **Group chats diffuse responsibility** — everyone sees the message; nobody owns the outcome.
4. **Privacy is all-or-nothing** — the same thread that coordinates care also leaks medicines and diagnoses.

The design response is **Loop**: an agent that runs a loop, not a broadcast. One named owner, one deadline, one confirmation. If confirmation doesn't arrive, the concern climbs a defined ladder until a human resolves it or a clinician takes over.

**Hard boundary:** Loop never diagnoses, never advises on medication, and never decides someone is fine. It routes concerns; clinicians decide care. Mr Rao controls who sees what, per person and per field.

---

## 2. Narrative structure

The page is written like an essay with evidence, moving from empathy to mechanism to proof to rules:

| Section | Job | Emotional beat |
|---|---|---|
| Hero | State the thesis and show the messy week | "This could happen to my family." |
| 01 Problem | Name the failure modes, including the group-chat contrast | Recognition |
| 02 The Loop | Give the method a memorable five-verb rhythm | Clarity |
| 03 Live walkthrough | Let the visitor watch both systems run the same week | Conviction |
| 04 Care shop | Turn a care need into one small consult, with source receipts | Relief |
| 05 Privacy | Hand the visitor Mr Rao's controls | Trust |
| 06 Escalation | Show worry travelling deliberately, not virally | Reassurance |
| 07 Guardrails | State what the agent will never do | Safety |

Copy stays concrete and human ("Morning call to Mr Rao — no answer") and avoids clinical claims or jargon. The site never presents Loop as a medical device.

---

## 3. Visual language

### Mood
**A warm paper dossier with a control room inside it.** Most of the page reads like a well-typeset report: cream paper, ink, editorial serif, generous whitespace. The interactive demo interrupts that calm with a deep green-black console, signalling "this is the working machinery."

### Tokens

| Token | Value | Use |
|---|---|---|
| Paper | `#f5f1e8` / `#efe9dc` | Page and alternating section backgrounds |
| Ink | `#152522` | Primary text |
| Muted | `#5d6c67` | Secondary text |
| Teal (brand/trust) | `#0d5c4f`, tints to `#bfe6d8` | Primary actions, Loop's identity, verified states |
| Amber (attention) | warm ochre | Watches, missing confirmations |
| Red/clay (escalation) | warm brick | Overdue, escalated, overshared |
| Console | deep green-black surfaces | Demo section only |

Colour is semantic, never decorative: teal means "confirmed / owned / safe", amber means "waiting", clay-red means "unresolved risk".

### Typography
- **Fraunces** (variable serif) for headlines and pull-quotes, with italic emphasis on the key noun of each headline ("One blind spot.", "proof.", "right person."). Gives the subject dignity and warmth.
- **Inter** for body copy and UI.
- **IBM Plex Mono** for timestamps, step labels, eyebrow labels, thresholds, and code — the "ledger" voice.

### Composition
- Strong left-aligned editorial heads with a short lede; numbered eyebrows (`01 · THE PROBLEM`) act as chapter marks.
- Cards with soft borders and restrained radii rather than heavy shadows.
- The dark demo is the page's centrepiece, with a three-column "control room" on desktop: concern status + signals, tasks + activity feed, and the consent-filtered role view.
- Small diagrams are drawn as HTML/CSS rather than screenshots so they stay legible and responsive: the assumption panel, the escalation ladder, the architecture strip.

### Motion
- Reveal-on-scroll is a subtle fade/rise once per section; nothing loops for decoration.
- The demo animates state changes only: concern bar filling, new feed entries appearing, task pills changing state, alerts sliding in.
- All of it is disabled under `prefers-reduced-motion`.

---

## 4. The demo as a design argument

The demo is a deterministic state machine, not a video. Same inputs, same outputs, inspectable step by step.

**State at each step:** day/time, missed-call count, concern rung (L0–L4 visualised on the badge + filled bar), reason ("Why now"), visit status line, tasks (owner, due, status, note), alert card, and new feed entries.

### With Loop — 12 steps

1. Mon 08:15 — first missed call. Concern L0 *Calm*. "Watching, not worrying yet."
2. Tue 08:15 — second missed call. L1. Loop explains the pattern in-line ("Loop reasoning") before acting.
3. Tue 08:40 — asks **one named person**, Dev, a yes/no question with a deadline.
4. Tue 08:42 — Dev says "I'll try." Loop refuses to record a maybe as a commitment and re-asks for yes/no.
5. Tue 08:43 — "Yes — before 6." Task becomes `promised`; owner Dev, due Tue 18:00.
6. Tue 18:15 — follow-up sent. No reply. Task `unconfirmed`. L2 *Concern*.
7. Wed 08:10 — second follow-up. Task `overdue` (unconfirmed 14h).
8. Wed 08:20 — pattern recognised: 2 missed calls + 1 unconfirmed visit + daughter travelling + no confirmed contact since Sunday. L3 *Escalated* to Priya with **schedule and visit status only; health notes withheld**.
9. Wed 08:35 — Priya authorises a clinic welfare call.
10. Wed 08:40 — clinic asked yes/no with minimum needed data; two tasks now tracked.
11. Wed 08:45 — clinic commits (call 11:00, visit 16:00 if no answer).
12. Wed 16:05 — **visit confirmed**. Clinic task `confirmed`; Dev's task `closed` (superseded, never confirmed). Priya notified. Closed 55h after the first missed call, one confirmed visit, zero medical advice.

### Group chat — 8 steps

The counterfactual uses the same people and week. Priya posts; Dev assumes he's fine; a friend replies "someone closer should go"; five people see it; no task exists; Priya asks again and gets silence; Wednesday she assumes someone went; the thread is also leaking the health note ("Mild hypertension, last BP 138/86") to all five members. Ends unresolved after 48h. The role view in chat mode deliberately shows the same thread to everyone, with health fields tagged **overshared** — switching roles changes nothing.

### Why a step engine rather than an animation
It makes the invisible work of coordination inspectable at any moment, lets the visitor scrub back and forth, and lets the consent matrix change the same moment in time under different permissions.

---

## 5. Privacy model

Consent is modelled as a **person × field matrix** (3 people, 6 fields = 18 grants), owned solely by Mr Rao.

Fields: check-in status, visit tasks, visiting hours, health notes, medicines, home & key.

Defaults: Priya 6/6; Dev 3/6; Dr. Nair 4/6.

- The consent matrix and the demo share one live state. Toggling a switch updates the total, writes an audit line ("Dev can no longer see health notes · just now"), and rebuilds the current role view immediately.
- Each role view shows **shared** fields and locked placeholders ("Hidden by Mr Rao") rather than silently omitting them, so the boundary is legible.
- The demo's escalation message to Priya at L3 uses task-level visibility only; the full event feed (which mentions the reasoning) is the operator's simulation view, not a message sent to her.
- Design principle: **consent at read time** — the filter runs when a view is built, so revocation takes effect on the very next read.

---

## 6. Escalation ladder

Worry travels by rule, not by mood:

| Rung | Trigger | Recipient | Disclosure limit |
|---|---|---|---|
| L0 Notice | continuous | none | correlates signals; no message |
| L1 Nudge owner | 0–2h | the person who promised | between the two of them |
| L2 Ask a backup | 2–6h | one other consented person | one name, one question — never a group blast |
| L3 Authorised family | 6–24h | authorised contact (Priya) | schedule + task status only; clinical detail withheld unless consented |
| L4 Clinician | 24h+ or health signal | GP / clinic | clinical context for a human decision |
| L5 Emergency | immediate threat to life | emergency services + family | human-confirmed last resort |

No silent jumps: the agent never skips a rung without recording why. The demo lands at L3, then reaches L4 through Priya's authorisation.

---

## 7. Guardrails

Six rules shown on the page as non-negotiables:

1. **No diagnosis, ever** — no interpretation of symptoms, no "he's fine".
2. **Yes or no** — vague replies are not plans; re-ask, record unanswered.
3. **One owner** — tasks cannot belong to a group.
4. **Minimum disclosure** — each recipient gets the least they need.
5. **Human override** — Mr Rao (or his authorised person) can pause or change any rule.
6. **Full audit** — every grant, view and escalation is logged.

---

## 8. Architecture & data model

The site presents a clean separation of responsibilities:

- **Signals** (calls, replies, confirmations, clinic updates) flow into the coordinator.
- **Planner** — the language model drafts questions and re-asks; it does not hold truth.
- **Task ledger** — holds state, owners, deadlines, confirmations.
- **Escalation policy** — deterministic thresholds and recipients.
- **Consent filter** — limits disclosure per viewer at read time.

Rule: *the model proposes, the ledger decides, a human confirms.*

The sample `task.json` encodes the key constraints directly in the schema: `owner`, `promise`, `status` (`promised → confirmed`), `confirmed_by: null`, `visible_to`, and an `audit` trail. Health details are stored separately and never attached to the visit task.

---

## 9. Accessibility & responsiveness

- Semantic landmarks, skip link, focus-visible outlines, labelled switches and controls.
- Mode switch uses `aria-pressed`; role views are an ARIA tablist with roving tabindex and ←/→/Home/End support; the role panel is a polite live region.
- Reduced-motion users get instant state changes and no scroll reveals.
- Layout steps down from desktop (three-column control room) to tablet (two columns) to mobile (single column); the comparison and consent tables scroll horizontally with an explicit "Swipe sideways" hint on small screens.
- Text and essential UI meet contrast on both paper and dark surfaces.

## 10. Scope notes

- This is a **concept site**, not a clinical product. All names, timestamps and clinical details are fictional.
- The care demo is front-end only; there is no persistence or real messaging for it. State resets on reload.
- The care shop is local-first but can talk to the optional FastAPI app in `apps/api` for Olostep availability checks and consult submission. Without the API it stays in the browser with labelled demo snapshots.
- The event feed in "With Loop" shows Loop's reasoning to the visitor as an operator-level view; in a production system those reasoning entries would themselves be subject to per-recipient visibility rules.

## 11. Care shop

The shop is placed **after the care demo**, because it answers the next question a family actually has: "the visit happened — now what do we need?" Its visual language borrows the calm retail grammar of a wellness brand (warm paper, large product imagery, soft cards, short labels) while keeping Loop's serif/mono voice.

- **Products are care objects, not a marketplace.** Medicines, a BP cuff, a pill organiser. Each card carries one category tag, one pack description and one price, so the decision stays small.
- **One-panel consult.** Adding an item opens no wizard. The drawer holds items with quantity steppers, one optional note, one total and one primary action. The user can always see the whole request at once.
- **Two kinds of truth.** A product's availability is either a **live Olostep receipt** (source host, excerpt, credits) or a **labelled snapshot**. The fallback is styled differently and says "not a live price" so the demo never implies verification it does not have.
- **Consent travels with the consult.** The note is shared with the clinic, not broadcast; the audit chain receives only item IDs, counts and the total. The free-text note is intentionally excluded from the audit payload.
- **Olostep stays behind the allowlist.** Queries are medicine names only (never a person, condition or phone), and scraped URLs must match the pharmacy allowlist in the API. Scraped pages are treated as untrusted data.

## 12. Language, sound and the care record

- **Three languages, one voice.** EN/हिंदी/मराठी is a header control, stored locally and reflected in `<html lang>`. The translated layer is deliberately the *interface* (navigation, hero, shop, consult, care record), not the long essay sections, where a machine-quality translation would undermine the writing.
- **Sound is state, not decoration.** The demo's Web Audio cues fire only when a step actually changes: a two-tone tick for progress, a lower pair when concern rises, a resolving chord when the loop closes. While playing, the same moment is narrated with speech synthesis ("Mr Rao update…") so the current condition is audible, not only visible. The toggle is persisted and the visual state never depends on sound.
- **The care record is the privacy model made concrete.** Patient, supervising doctor, prescription, next review, location, medicine times and practical help sit in one dashboard with a surveillance status and a line stating exactly what the clinic and the neighbour can see. Refill buttons route into the same one-panel consult rather than a second flow, and the clinic card can run the Olostep availability check without leaving the page.
- **A guide, not an oracle.** The Loop guide is a deliberately small assistant: it matches intent against the page's own sections and links there. It is local, private and honest about its scope - no model key, no hidden network call.

## 13. Slide view

The page can also be read as a horizontal deck. A header toggle turns each top-level section (and the footer) into a full-viewport slide in a snap-scrolling x-axis track; inner content still scrolls vertically inside a slide, so nothing is cut off. The nav becomes a section index with a current marker, arrow keys and prev/next controls move between slides, and anchor links (including the guide's) resolve to slide positions. The preference persists, but the default stays vertical: an essay first, a deck on demand.
- **The map is honest about being a map.** It is a stylised SVG of Kothrud with the clinic pinned, hours, and a link out to OpenStreetMap. No fake live location, no third-party tracking script.
