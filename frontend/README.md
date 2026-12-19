# Frontend

Every browser-facing app lives in its own subfolder here, so they can be changed independently.

```
frontend/
├── loop/        # Loop — care-coordination concept site (plain HTML/CSS/JS)
└── (your existing frontend goes here, e.g. frontend/app/)
```

## Adding your existing frontend

Copy (or move) the project folder in as its own subfolder, for example:

```bash
cp -R "/path/to/your-frontend" frontend/app
```

Then commit it:

```bash
git add frontend/app
git commit -m "Add existing frontend"
git push
```

If it is a build-based app (React/Vite/etc.), do not commit `node_modules/` or `dist/` — they are already ignored.

## Loop

`frontend/loop/` is a self-contained static site. Open `loop/index.html`, or serve it:

```bash
cd frontend/loop
python3 -m http.server 8765 --bind 127.0.0.1
```

See `loop/README.md` for the demo and `loop/DESIGN.md` for the design rationale.
