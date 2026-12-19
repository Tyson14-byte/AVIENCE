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

## Working together

```bash
git pull                      # get the latest before you start
git checkout -b my-change     # work on a branch
# ...edit files...
git add -A && git commit -m "describe the change"
git push -u origin my-change  # open a pull request on GitHub
```

Keep frontend changes inside `frontend/` and backend changes inside `apps/api/` so the two of you rarely touch the same files.
