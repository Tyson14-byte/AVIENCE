# Loop — care that closes the loop

A designed website and interactive concept for an AI care-coordination agent that helps Mr Rao, 72, who lives alone, and the people around him turn promises into confirmed actions, protect his privacy, connect missed signals, and escalate real concerns to the right person — while never making medical decisions.

**Core line:** *Promises are not proof.*

## Run it

No build step. Open `index.html` directly, or serve the folder:

```bash
cd frontend/loop        # from the repository root
python3 -m http.server 8765 --bind 127.0.0.1
# → http://127.0.0.1:8765/
```

Google Fonts (Fraunces, Inter, IBM Plex Mono) load from the network; offline, the page falls back to system serif/sans/mono stacks.

## What's on the page

| # | Section | What it does |
|---|---------|--------------|
| — | Hero | Mr Rao's week at a glance, with a chat mock that shows the problem — and the badge "Promises are not proof." |
| 01 | The problem | Three partial views, one blind spot; the false-assumption panel; group-chat vs. Loop comparison table. |
| 02 | The loop | Notice → Assign → Commit → Verify → Escalate. |
| 03 | Live walkthrough | The interactive demo: one week, two systems. |
| 04 | Privacy | Interactive consent matrix; Mr Rao alone controls access. |
| 05 | Escalation | The L0–L5 ladder with time thresholds and disclosure limits. |
| 06 | Guardrails | Six hard rules the agent cannot cross. |
| 07 | Under the hood | Architecture, design decisions and the task schema. |

## The demo

A self-contained state machine (`js/app.js`) driven by scenario data (`js/data.js`).

- **With Loop** — 12 steps. Monday's missed call is watched; Tuesday's second miss prompts a named ask to Dev, the neighbour. "I'll try" is not accepted as a yes; an explicit "Yes" creates a task with one owner and one deadline. The 18:15 follow-up goes unanswered, the task goes overdue, and Loop escalates to Priya — the authorised contact — with schedule and visit status only. Priya authorises a clinic welfare call. The clinic commits, visits and confirms at Wed 16:05. Loop closes; health detail stays with the clinical team.
- **Group chat** — 8 steps. The same incident in a thread: "someone should go", seen by five, no owner, no deadline. By Wednesday Priya assumes a visit happened (it didn't) and Mr Rao's health note is visible to the whole group. Unresolved after 48 hours.

Controls: play/pause, step forward/back, restart, timeline scrubber, and **mode switch**. The role tabs show exactly what each person sees at the current step.

### Consent matrix

18 switches — six data fields for each of Priya, Dev and Dr. Nair. Defaults: Priya 6/6, Dev 3/6 (no health notes, medicines or home/key), Dr. Nair 4/6 (no visiting hours or home/key). Every toggle updates the count, logs a one-line audit message, and immediately changes the demo's role views for the current step, including fields marked "Hidden by Mr Rao". In group-chat mode the roles show the same unfiltered thread with health fields tagged "overshared".

## Files

```
loop-care/
├── index.html            page markup + inline SVG icon sprite
├── styles/
│   ├── base.css          tokens, reset, typography, nav, hero
│   ├── sections.css      problem, loop, privacy, escalation, guardrails, architecture, footer
│   ├── demo.css          dark control-room demo UI
│   └── responsive.css    breakpoints down to small phones
├── js/
│   ├── data.js           scenario timelines, people, fields, consent defaults
│   └── app.js            demo engine, playback, consent filtering, role views, reveal observer
├── DESIGN.md             design rationale and system rules
└── README.md
```

## Accessibility & behaviour notes

- Skip link; landmarks; labelled buttons and switches; `aria-pressed` mode switch; tablist role tabs with roving tabindex and ←/→/Home/End keyboard navigation.
- `prefers-reduced-motion` disables reveal animations and smooth scrolling.
- Sideways-scrolling tables show a "Swipe sideways" hint on small screens.
- All data is fictional and lives only in the browser; no network calls.

See [DESIGN.md](DESIGN.md) for the reasoning behind the concept, content, and visual system.
