# AVIENCE API (`apps/api/`)

FastAPI backend implementing the frozen contract in [`docs/api-contract.md`](../../docs/api-contract.md):
commitment ledger (who may `check_in` is enforced in `app/services/commitment.py`),
consent firewall, escalation ladder, hash-chained Ed25519 audit log, concerns
routing, and the Olostep-powered care graph (demo snapshots when no key is set).

## Run locally

```bash
cd apps/api
python3 -m venv .venv && source .venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
cp .env.example .env                                  # optional — sets DEMO_MODE=true for local runs
DEMO_MODE=true uvicorn app.main:app --host 127.0.0.1 --port 8000
# API + docs:  http://127.0.0.1:8000/api/health , http://127.0.0.1:8000/docs
# Loop frontend is served at http://127.0.0.1:8000/
```

No setup needed for the local demo: on first start the DB is created in
`data/avience.db` and seeded deterministically (circle `c1`, members
`m_iyer/m_ananya/m_rao/m_meera/m_coord`, commitments `k_medam/k_visit/k_pharmacy/k_call`)
at the simulated clock `2026-12-19T08:00:00+05:30`.

**Auth:** `DEMO_MODE` defaults to `false` (fail-safe). When `DEMO_MODE=true`,
the demo accepts `X-Member-Id: m_rao` or the signed `saath_actor` cookie set by
`POST /api/session/switch` (cookie name retained for `docs/api-contract.md`
compatibility). Outside demo mode, `X-Member-Id`, `/api/session/switch`,
WebSocket `?member_id=`, and `/api/demo/*` mutations are disabled, and
`SESSION_SECRET` + `AUDIT_PRIVATE_KEY_B64` are required. Production deployments
holding real health data must replace role-switch cookies with real user
authentication (e.g., passwords / OAuth / OIDC).

## Verify

```bash
python3 scripts/smoke_test.py            # 57 contract checks against a running server
python3 scripts/verify_audit.py          # standalone audit-chain verification
```

## Configuration

See `.env.example`. Key vars: `DATABASE_URL` (SQLite default, Postgres via URL),
`DEMO_MODE`, `SESSION_SECRET`, `AUDIT_PRIVATE_KEY_B64` (required outside demo
mode), `OLOSTEP_API_KEY` (optional — without it the care graph serves labelled
`fallback=true` demo snapshots and spends no credits), `OLOSTEP_WEBHOOK_TOKEN`,
`SCHEDULER_ENABLED`, `PORT`.

## Deploy

One process serves API + frontend, so any Python host works:

- **Render** (blueprint at repo root): `render.yaml` — connect the repo and deploy.
- **Docker**: repo-root `Dockerfile` (`docker build -t avience . && docker run -p 8000:8000 avience`).
- **Procfile** hosts: repo-root `Procfile` is ready.

`POST /api/demo/reset` reseeds the demo deterministically; it is gated on
`DEMO_MODE=true` (the default here, intended for the hackathon demo).
