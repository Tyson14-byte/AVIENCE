# Backend

This folder is for the server-side code (API, database, auth) built by the backend collaborator.

## Adding the backend

If the code lives on another machine or branch:

```bash
# from the repository root
git pull
# copy the backend files in, or merge the branch that contains them
```

If it is being pushed from this machine, place it in this folder and:

```bash
git add backend
git commit -m "Add backend"
git push
```

## Conventions

- Keep secrets out of the repo: use `.env` (already gitignored) and document required variables in `backend/.env.example`.
- Add a short `backend/README.md` section (or update this file) with setup and run instructions.
- Update the root `README.md` structure section if the layout changes.
