# AVIENCE

Shared project by Vivek (frontend) and a collaborator (backend).

## Structure

```
AVIENCE/
├── frontend/            # everything the browser runs
│   ├── loop/            # Loop care-coordination site (HTML/CSS/JS, no build step)
│   └── README.md        # how to add/run frontend apps
├── backend/             # server-side code (owned by the backend collaborator)
│   └── README.md        # how to add it
└── README.md
```

## Run the frontend locally

```bash
cd frontend/loop
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

Or just open `frontend/loop/index.html` in a browser.

The backend directory is a placeholder until the backend collaborator pushes their code.

## Working together

```bash
git pull                      # get the latest before you start
git checkout -b my-change     # work on a branch
# ...edit files...
git add -A && git commit -m "describe the change"
git push -u origin my-change  # open a pull request on GitHub
```

Keep frontend changes inside `frontend/` and backend changes inside `backend/` so the two of you rarely touch the same files.
