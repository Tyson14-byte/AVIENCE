# Your frontend app

Put your existing frontend project in this folder (HTML/CSS/JS, React, whatever it is).

```
frontend/
├── loop/   # Loop care-coordination site
└── app/    # ← your frontend goes here
```

Copy it in from Terminal:

```bash
cp -R "/path/to/your-frontend/." /Users/vivek/AVIENCE/frontend/app/
```

Then commit and push:

```bash
cd /Users/vivek/AVIENCE
git add frontend/app
git commit -m "Add my frontend"
git push
```

If it is a build-based app (React/Vite/Next), `node_modules/` and `dist/` are already gitignored.
