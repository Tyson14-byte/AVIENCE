# Loop — care that closes the loop

A designed website and interactive concept for an AI care-coordination agent that helps Mr Rao, 72, who lives alone, and the people around him turn promises into confirmed actions, protect his privacy, connect missed signals, and escalate real concerns to the right person — while never making medical decisions.

**Core line:** *Promises are not proof.*

## Run it

No build step. Open `index.html` directly, or serve the folder:

```bash
cd frontend/loop        # from the repository root
python3 -m http.server 8765 --bind 127.0.0.1
# then open the local address printed by the server
```

Google Fonts (Fraunces and Inter) load from the network; offline, the page falls back to system serif/sans stacks. Monospace is a system stack.

## What's on the page

| # | Section | What it does |
|---|---------|--------------|
| — | Hero | One-line description, one button (Watch the demo), Mr Rao's week at a glance with the badge "Promises are not proof.", and a short "what we built" strip. |
| 01 | The problem | Three partial views, one blind spot; the false-assumption panel; group-chat vs. Loop comparison table. |
| 02 | How it works / The loop | Notice → Assign → Commit → Verify → Escalate (and Notice → Ask → Confirm → Follow up summary). |
| 03 | Live demo / walkthrough | The interactive demo: one week, two systems, voiced playback, health tracker, care finder. |
| 04 | Care shop | Medicines, devices and care kits; a one-panel consult; Olostep availability receipts. |
| 05 | Privacy & safety | Interactive consent matrix; Mr Rao alone controls access; what Loop will not do. |
| 06 | Escalation | The L0–L5 ladder with time thresholds and disclosure limits. |
| 07 | Care | Current medicines, prescription, current doctor (tap-to-call), hospital with map, find-nearby-care search, clinic consult, and Olostep availability. |
| 08 | Guardrails | Six hard rules the agent cannot cross. |

## The demo

A self-contained state machine (`js/app.js`) driven by scenario data (`js/data.js`).

- **With Loop** — 12 steps. Monday's missed call is watched; Tuesday's second miss prompts a named ask to Dev, the neighbour. "I'll try" is not accepted as a yes; an explicit "Yes" creates a task with one owner and one deadline. The 18:15 follow-up goes unanswered, the task goes overdue, and Loop escalates to Priya — the authorised contact — with schedule and visit status only. Priya authorises a clinic welfare call. The clinic commits, visits and confirms at Wed 16:05. Loop closes; health detail stays with the clinical team.
- **Group chat** — 8 steps. The same incident in a thread: "someone should go", seen by five, no owner, no deadline. By Wednesday Priya assumes a visit happened (it didn't) and Mr Rao's health note is visible to the whole group. Unresolved after 48 hours.

Controls: play/pause, step forward/back, restart, timeline scrubber, and **mode switch**. The role tabs show exactly what each person sees at the current step.

**Playback is voiced:** pressing Play narrates each step aloud (browser speech synthesis) with a different voice per person — Loop assigns every task out loud ("Task assigned: Visit Mr Rao, to Dev · neighbour, due Tue 18:00. Please reply yes or no."), Mr Rao's missed call arrives as a **voicemail** (beep + his slower, lower voice), and he leaves a thank-you voicemail when the loop closes. Soft UI tones (clicks, step ticks, escalation alert, resolution chime) play underneath; the speaker button in the toolbar mutes/unmutes (remembered per browser), and a caption bar always shows who is speaking, even when muted.

**Horizontal slide deck:** the top nav (Problem / The loop / Demo / Privacy / Escalation / Design) slides between full-page slides sideways instead of scrolling vertically — also via the floating ‹ › controls (bottom-right, with a slide counter), ←/→ arrow keys, and swipes on touch screens. The URL hash stays in sync (`#demo` deep-links straight to the demo slide, Back/Forward work), and "Run the demo" slides over then starts playback with voices.

### Consent matrix

18 switches — six data fields for each of Priya, Dev and Dr. Nair. Defaults: Priya 6/6, Dev 3/6 (no health notes, medicines or home/key), Dr. Nair 4/6 (no visiting hours or home/key). Every toggle updates the count, logs a one-line audit message, and immediately changes the demo's role views for the current step, including fields marked "Hidden by Mr Rao". In group-chat mode the roles show the same unfiltered thread with health fields tagged "overshared".

### Care shop + consult

After the care loop, the shop turns needs into one small consult instead of a maze of forms:

- Product cards for medicines, devices and care kits, filtered by category. **Add to consult** keeps a running bag (persisted in `localStorage`); the header bag and the shop pill show the count.
- The **consult drawer** is deliberately one panel: items with quantity steppers, one optional note, one total, one **Send to consult** button. No multi-step wizard.
- **Check** on a product asks the local API for availability. With `OLOSTEP_API_KEY` set, the API searches only allowlisted pharmacy domains and scrapes one source, returning a real source receipt; without a key it returns a clearly labelled demo snapshot. The UI never presents a fallback as a live price.
- Sending a consult posts to `POST /api/shop/consult`, which appends the request to `apps/api/data/consults.jsonl` and hashes it into the audit chain. If the API is not reachable, the UI says "Demo mode: saved in this browser only."

The frontend stays static-first. To connect it to the API from a separate static server, pass the API origin: `http://127.0.0.1:8765/?api=http://127.0.0.1:8000`.

### Care record + clinic map

Inside the shop, Mr Rao's care record shows the patient, the supervising doctor, the prescription review date and the three current medicines (each with a **Refill** action that drops it straight into the consult). A status pill marks him as under care surveillance, and a footnote states which fields each person may see. Next to it, a stylised Kothrud map pins Dr. Nair's clinic with hours and an **Open in Maps** link (OpenStreetMap, no key required).

### Language & sound

- The header switches the interface between **English (EN)**, **हिंदी (हिं)** and **मराठी (मरा)**. The choice is saved in `localStorage` and updates `<html lang>`; navigation, hero, shop, consult and care-record strings are translated, long-form essay sections stay English.
- The demo's play button has a sound toggle. Step changes play a short Web Audio chime (a softer two-tone for alerts, a resolved chord at the end) with no audio files to download. While the week is playing, Mr Rao's condition is also narrated with the browser's speech synthesis ("Mr Rao update…"), so people who are not looking at the screen can follow. The preference is saved; muted users get silence with the same visual cues.
- The **Tasks** panel has a `+` button: add your own task with a title and owner, and remove it again. Custom tasks stay through step changes.
- The **Loop guide** button (bottom right) opens a small on-site assistant. It matches your question against this page's sections (consult, shop, Olostep, privacy, escalation, care, languages) and links you to the right one. It runs fully in the browser - no question leaves the page.

### Slide view

The header's slide button turns the whole page into a horizontal deck: every top-level section (and the footer) becomes one full-width slide with snap scrolling, arrow-key support, prev/next controls and a slide counter. Nav links, the guide's links and in-page CTAs jump between slides, and the controller highlights the current section in the nav. The choice is saved in `localStorage`; toggling it off returns you to the same section in normal vertical reading.

## Files

```
frontend/loop/
├── index.html            page markup + inline SVG icon sprite
├── assets/               editorial product illustrations (SVG)
├── styles/
│   ├── base.css          tokens, reset, typography, nav, hero
│   ├── sections.css      problem, loop, privacy, escalation, guardrails, architecture, footer
│   ├── shop.css          care shop, product cards, consult drawer, Olostep receipts, care dashboard, guide
│   ├── slides.css        slide-view toggle, horizontal deck, slide controls
│   ├── demo.css          dark control-room demo UI, captions, care finder
│   ├── responsive.css    breakpoints down to small phones
│   └── deck.css          horizontal slide deck (applied by js/deck.js)
├── js/
│   ├── i18n.js           EN/हिंदी/मराठी dictionary + applier
│   ├── data.js           scenario timelines, people, fields, consent defaults
│   ├── shop-data.js      medicine/device catalog with labelled snapshots
│   ├── app.js            demo engine, playback + narration script, consent filtering, role views, reveal observer
│   ├── sound.js          per-person spoken voices, voicemail beeps, UI tones, captions
│   ├── deck.js           horizontal slide navigation for the top nav
│   ├── care.js           "Find care near Mr Rao" — Olostep via the API when connected,
│   │                     labelled demo snapshots on the static page
│   ├── health-tracker.js medicine + exercise tracker (API-backed, demo fallback)
│   ├── shop.js           product grid, consult bag, API checks, toasts
│   ├── guide.js          on-site helper chatbot (local knowledge base)
│   └── slides.js         slide-view controller (horizontal deck, snap, keyboard, counter)
├── DESIGN.md             design rationale and system rules
└── README.md
```

## Accessibility & behaviour notes

- Skip link; landmarks; labelled buttons and switches; `aria-pressed` mode switch; tablist role tabs with roving tabindex and ←/→/Home/End keyboard navigation.
- `prefers-reduced-motion` disables reveal animations and smooth scrolling.
- Sideways-scrolling tables show a "Swipe sideways" hint on small screens.
- The care demo is browser-only. The shop optionally calls the local API for Olostep availability checks and consult submission; without it, the shop stays local with labelled snapshots.
- The consult drawer is a modal dialog with Escape-to-close, a focus trap, and focus restoration to the element that opened it.

See [DESIGN.md](DESIGN.md) for the reasoning behind the concept, content, and visual system.
