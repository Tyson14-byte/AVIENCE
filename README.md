# AVIENCE

Care-circle coordination for older adults: commitment ledger, consent firewall,
escalation ladder, audit chain, and an Olostep-powered verified care graph.

## Structure

```
AVIENCE/
├── frontend/            # everything the browser runs
│   ├── loop/            # Loop care-coordination site (HTML/CSS/JS, no build step)
│   └── README.md        # how to add/run frontend apps
├── apps/api/            # backend API (Python)
├── backend/             # backend notes / drop zone
├── docs/                # frozen API contract, state machines, seed scenario
├── keys/                # local keys (never commit secrets)
└── README.md
```

## Run the frontend locally

```bash
cd frontend/loop
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

Or just open `frontend/loop/index.html` in a browser.

## Backend

The API lives in `apps/api/`. See `docs/api-contract.md` for the frozen contract and `backend/README.md` for notes.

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
