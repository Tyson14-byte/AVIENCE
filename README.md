# AVIENCE

Care-circle coordination for older adults: commitment ledger, consent firewall,
escalation ladder, audit chain, and an Olostep-powered verified care graph.

## Structure

```
AVIENCE/
├── frontend/loop/       # Loop care-coordination site (HTML/CSS/JS, no build step)
├── apps/api/            # FastAPI backend (app/main.py implements docs/api-contract.md)
├── backend/             # backend notes / drop zone
├── docs/                # frozen API contract, state machines, seed scenario
├── keys/                # audit public key for the demo signing key (never commit secrets)
├── render.yaml          # one-click Render deploy (API + frontend, single process)
├── vercel.json          # Vercel deploy of the static frontend
├── Dockerfile           # generic container deploy
└── README.md
```

## Run everything (recommended)

```bash
cd apps/api
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
# Frontend: http://127.0.0.1:8000/     API health: http://127.0.0.1:8000/api/health
# API docs: http://127.0.0.1:8000/docs
```

The API auto-seeds the frozen demo scenario on first start (5 members, 4
commitments, simulated clock `2026-12-19T08:00+05:30`). Auth: send
`X-Member-Id: m_rao` (or `POST /api/session/switch` for a cookie).

Verify the contract end-to-end: `python3 apps/api/scripts/smoke_test.py`
(57 checks; needs the server above running).

## Frontend only

```bash
cd frontend/loop
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

Or just open `frontend/loop/index.html` in a browser.

## Deploy

- **Full app (recommended):** Render blueprint (`render.yaml`) — one web
  service runs the API and serves the frontend. Or the repo-root `Dockerfile`.
- **Frontend only:** Vercel (`vercel.json` deploys `frontend/loop`), or GitHub
  Pages from the `gh-pages` branch (repo Settings → Pages → Deploy from a
  branch → `gh-pages`). To refresh it: copy `frontend/loop/*` to the root of
  the `gh-pages` branch and push.

Backend details, env vars and verification scripts: see `apps/api/README.md`.
Contract: `docs/api-contract.md`. Seed scenario: `docs/seed.md`.

```bash
cd apps/api
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
# app + shop frontend: http://127.0.0.1:8000/
# API health: http://127.0.0.1:8000/api/health
# care-shop endpoints: /api/shop/catalog, /api/shop/check, /api/shop/consult
```

Set `OLOSTEP_API_KEY` to switch the shop's availability checks from labelled demo snapshots to live Olostep searches/scrapes over the pharmacy allowlist. Consult requests are written to `apps/api/data/consults.jsonl` and hashed into the audit chain.

If you serve the frontend from a separate static server, point it at the API: `http://127.0.0.1:8765/?api=http://127.0.0.1:8000`.

## Working together

```bash
git pull                      # get the latest before you start
git checkout -b my-change     # work on a branch
# ...edit files...
git add -A && git commit -m "describe the change"
git push -u origin my-change  # open a pull request on GitHub
```

Keep frontend changes inside `frontend/` and backend changes inside `apps/api/` so the two of you rarely touch the same files.
