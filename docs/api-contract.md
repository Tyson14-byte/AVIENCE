# Saath API Contract — FROZEN v1 (H1)

Base: `/api`. JSON in/out. All timestamps ISO-8601 with offset (demo clock, `Asia/Kolkata` default).
Friend codes against this file. Field renames require both-person approval.

## Auth: role-switch session (demo)

- `POST /api/session/switch` `{member_id}` → sets HttpOnly signed cookie `saath_actor`.
- Or header `X-Member-Id: m_rao` on any call. Header wins if both present.
- `GET /api/session/me` → `{member_id, role, circle_id}`.
- Actor resolution order: `X-Member-Id` header → cookie → 401 `UNAUTHENTICATED`.
- Roles: `elder | family | helper | professional | coordinator | payer`.

## Standard error shape (every error)

```json
{ "error": { "code": "FORBIDDEN_SCOPE", "message": "Member lacks health scope", "status": 403 } }
```

Codes: `UNAUTHENTICATED`(401) `FORBIDDEN`(403) `FORBIDDEN_SCOPE`(403) `NOT_FOUND`(404)
`VALIDATION`(422) `INVALID_TRANSITION`(409) `PII_REJECTED`(422) `DOMAIN_NOT_ALLOWED`(422)
`RATE_LIMITED`(429) `WEBHOOK_BAD_TOKEN`(401) `INTERNAL`(500).

Success bodies are the resource objects below (no envelope), except list endpoints noted.

## Health & demo clock

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/api/health` | — | `{"status":"ok","clock":"2026-12-19T08:00:00+05:30","demo_mode":true}` |
| GET | `/api/demo/state` | — | `{"simulated_now":..., "circle_id":"c1", "version":3}` |
| POST | `/api/demo/advance` | `{"minutes":600}` | demo state + `{"jobs_run":[...]}`, runs due jobs synchronously |
| POST | `/api/demo/reset` | — | `{"reset":true,"simulated_now":...,"counts":{...}}` |
| POST | `/api/demo/tamper-audit` | `{"seq":3}` | demo-only: corrupts one audit row's payload_hash, then returns verify result |

## Session / members / circle

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/session/switch` | `{"member_id":"m_rao"}` | `{"member":{...}}` + cookie |
| GET | `/api/session/me` | auth | member object |
| GET | `/api/members` | `?circle_id=c1` | `{"members":[...]}` |
| GET | `/api/members/{id}` | — | member |
| GET | `/api/circles/{id}` | — | circle `{id:"c1",name,locality}` |

Member: `{id, circle_id, name, role, phone_masked}` — IDs frozen: `m_iyer` (elder),
`m_ananya` (family), `m_rao` (helper/neighbour), `m_meera` (helper/aide), `m_coord` (coordinator).

## Commitments

Commitment: `{id, circle_id, title, category, owner_id, backup_id, state, due_at, window_end_at, urgent, schedule_label, created_by}`.
Health fields (`health_notes`) are **never in the base commitment response**; they appear only in
consent-filtered views (`GET /api/commitments/{id}?view=care` for actors with health scope).

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/commitments` | `{title, owner_id, backup_id?, due_at, window_end_at, urgent?, category?, health_notes?}` (health_notes stored server-side only) | commitment |
| GET | `/api/commitments` | `?circle_id=c1&state=accepted` | `{"commitments":[...]}` (filtered per actor consent) |
| GET | `/api/commitments/{id}` | — | commitment (consent-filtered) |
| POST | `/api/commitments/{id}/transition` | `{"action":"check_in","evidence":"photo:ref"}` | commitment — actor from session/header |
| POST | `/api/commitments/{id}/accept` / `/decline` / `/check-in` | `{}` / `{"evidence":...}` | aliases of transition |
| GET | `/api/commitments/{id}/events` | — | `{"events":[{id,commitment_id,actor_id,action,from_state,to_state,created_at,payload}]}` |

Actions: `accept decline check_in mark_unconfirmed start_follow_up assign_backup escalate resolve expire`.
**INVARIANT: `check_in` (the only path to `completed`) requires actor == owner or assigned backup.**
No timeout, agent, or job may complete a commitment.

## Consents & visibility

Consent: `{id, circle_id, grantor_id, grantee_id, scope, status, granted_at, expires_at, revoked_at}`
scopes: `health | schedule | contact | billing`. Default deny. Payer role: always denied `health`.

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/consents` | `{grantee_id, scope, expires_at?}` (grantor = elder actor) | consent |
| POST | `/api/consents/{id}/revoke` | `{}` | consent (takes effect next call) |
| GET | `/api/consents` | `?member_id=m_rao` (grantee) | `{"consents":[...]}` |
| GET | `/api/visibility?member_id=m_meera` | — | `{"member_id":..., "scopes":{"health":false,"schedule":true,...}, "fields":[...]}` |

## Messages (simulated inbox)

Message: `{id, circle_id, recipient_id, commitment_id, kind, payload, created_at}` —
payload is **pre-filtered at build time** by consent (see state-machines). No health fields in logs/URLs.

| Method | Path | Notes |
|---|---|---|
| GET | `/api/messages?member_id=m_meera` | recipient inbox |

## Concerns

Concern: `{id, circle_id, raised_by, status, route, emergency_numbers:["112","108"], created_at}`.
Description stored server-side; **never echoed with clinical advice**. Advice-seeking text is stripped to a routing signal.

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/concerns` | `{description}` (actor = raiser) | concern + `message:"A human will review..."` |
| GET | `/api/concerns` | `?status=open` | `{"concerns":[...]}` (coordinator/elder) |
| POST | `/api/concerns/{id}/acknowledge` | `{}` (coordinator) | concern |
| POST | `/api/concerns/{id}/close` | `{}` (coordinator) | concern |

Status: `open → routed → acknowledged → closed`. Route: `clinician` if health-shared else `coordinator`.

## Care Graph & Olostep

Service: `{id, category, name, locality, phone, address, hours, verified, verification:{source,checked_at,expires_at}, sources:[{url,content_hash,fetched_at}], fallback:bool}`.
External fact: `{id, service_id, url, excerpt, content_hash, fetched_at, snapshot_path}`.

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/care-graph/discover` | `{"category":"pharmacy","locality":"Kothrud, Pune"}` | `{"services":[...], "fallback":bool, "call_id":...}` |
| GET | `/api/care-graph/services` | `?category=&locality=&verified=` | `{"services":[...]}` |
| GET | `/api/care-graph/metrics` | — | `{services, verified, sources, fallback_count, olostep_calls, credits_estimated}` |
| GET | `/api/services/{id}` | — | service + receipt (sources/facts) |
| POST | `/api/olostep/scrape` | `{"url":"https://www.1mg.com/..."}` | `{url, content_hash, excerpt, fallback}` (allowlist enforced) |
| GET | `/api/olostep/calls` | — | `{"calls":[{id,op,credits_estimate,credits_charged,fallback,created_at}]}` |
| GET | `/api/olostep/credits` | — | `{estimated_total, charged_total, by_op:{search,scrape,...}}` |
| POST | `/api/monitors` | `{"service_id":...}` or `{"url":...}` | monitor `{id,url,status,provider_monitor_id}` |
| GET | `/api/monitors` | — | `{"monitors":[...]}` |
| POST | `/api/monitors/{id}/check` | — | manual hash-diff check → `{changed, change_event?}` |
| POST | `/api/webhooks/olostep?token=...` | Olostep-shaped payload `{monitor_id,changed,url}` | `{ok:true}`; bad token → 401. On change: linked commitment window +30m, notify owner/backup |

Credit estimates (contract): search 15, scrape 1, llm_extract 10, answers 20, batch 1/url.
PII guard: queries/URLs containing names/phones/conditions/IDs → `PII_REJECTED` (422), nothing sent.

## Partners, sponsorship, service requests

Partner: `{id, name, category, verified, sponsored, disclosure}`.
**Firewall: `sponsored` never affects `verified`, ranking of safety-critical results, or escalation.**

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/api/partners` | `?category=&verified=true&sponsored=false` | `{"partners":[...]}` |
| GET | `/api/partners/{id}` | — | partner |
| POST | `/api/partners/{id}/click` | `{"context":"care_graph","commitment_id"?}` | `{logged:true}` — context whitelist, **no PHI** (health keys rejected) |
| POST | `/api/service-requests` | `{service_id, commitment_id?, note?}` | request `{status:"pending", approved_by:null}` |
| POST | `/api/service-requests/{id}/approve` | `{}` coordinator/elder only | sets `approved_by` (human), audits source+disclosure |
| GET | `/api/service-requests` | — | `{"requests":[...]}` |

## Audit

Entry: `{seq, prev_hash, entry_hash, signature, actor_id, action, entity_type, entity_id, payload_hash, timestamp}`.
Formula (frozen): `material = canonical_json({seq,prev_hash,actor_id,action,entity_type,entity_id,payload_hash,timestamp})` (sorted keys, `(",",":")` separators); `entry_hash = SHA256(material)`; `signature = Ed25519(entry_hash)`; genesis `prev_hash = "0"*64`. Payloads hashed only — health/PHI never stored in audit rows.

| Method | Path | Response |
|---|---|---|
| GET | `/api/audit?limit=100` | `{"entries":[...]}` |
| POST | `/api/audit/verify` | `{"valid":bool,"checked":n,"broken_at":seq|null}` |
| GET | `/api/audit/export` | JSONL download (one entry per line) |

## Contact

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/contact` | `{name, email, message}` rate-limited 5/min/IP | `{received:true}` |

## WebSocket

`WS /ws?member_id=m_rao` (or cookie). Server→client events (no PHI, ids/states/kinds only):
`commitment.updated`, `message.received`, `consent.updated`, `escalation.created`,
`concern.routed`, `care_graph.updated`, `monitor.changed`, `clock.advanced`, `scenario.reset`.
Envelope: `{"type": "...", "data": {...}, "at": "<simulated_now>"}`.
Filtering: events about a circle go only to its members; payloads consent-filtered like messages.
