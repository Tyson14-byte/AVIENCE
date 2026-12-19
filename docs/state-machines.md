# Saath State Machines & Rules — FROZEN v1 (H1)

## Commitment states

`proposed → accepted → completed` is the happy path. Everything else is a recovery path.
**`completed` is unreachable except via human `check_in` by owner or assigned backup.**

| From | Action | Actor rule | To | Side effects |
|---|---|---|---|---|
| proposed | accept | actor == owner | accepted | event + audit + WS |
| proposed | decline | actor == owner | declined | ripple: backup auto-paged (assign_backup) |
| proposed | assign_backup | coordinator or owner | proposed (backup set/replaced) | backup notified |
| accepted | check_in | actor == owner or backup | completed | evidence ref stored; late flag if after window_end |
| accepted | mark_unconfirmed | system job (window_end passed, no check_in) | unconfirmed | owner reminder |
| unconfirmed | start_follow_up | job (+15m) | follow_up | owner follow-up message |
| follow_up | assign_backup | job (+30m) | follow_up | backup paged; backup becomes eligible completer |
| follow_up | escalate | job (+45m) or backup no-show | escalated_l1 | family + coordinator |
| escalated_l1 | escalate | job (+90m) | escalated_l2 | coordinator human call |
| escalated_* | check_in | owner/backup | completed (late=True) | recovery recorded |
| escalated_* | resolve | coordinator (reason required) | closed_unresolved | audited override |
| accepted/unconfirmed | expire | job (window_end + 6h, still nothing) | expired | audited |
| any non-terminal | check_in by anyone else | — | **REJECT INVALID_TRANSITION** | test_no_autocomplete |

`resolve` never sets `completed`. Jobs may call only: mark_unconfirmed, start_follow_up,
assign_backup, escalate, expire. **No job/agent/tool path calls check_in.**

## Escalation thresholds (from `window_end_at`)

| Offset | Step | Condition |
|---|---|---|
| +0m | unconfirmed | no check_in by window_end |
| +15m | follow_up | still no check_in |
| +30m | backup paged | backup exists; else escalate immediately |
| +45m | L1 | no check_in (incl. backup no-show after paging) |
| +90m | L2 | no check_in; human coordinator owns |

Idempotent: each step fires once per commitment (event-log guard). All offsets compare to
`demo_state.simulated_now` in demo mode. **Quiet hours 22:00–07:00**: non-urgent notifications
deferred (state still advances; messages queued, sent at 07:00); `urgent=true` always sends.
Recipients must hold the relevant consent scope; sponsor/partner status never consulted.

## Consent states

`granted → revoked | expired` (no reactivation; new grant = new row). Grant fields:
grantor (elder), grantee, scope ∈ {health, schedule, contact, billing}, expires_at optional.

- **Default deny.** Every read/write path live-checks `check(grantee, scope)` at call time.
- Revoke/expire effective on the **next call** (no cache lag): subsequent payloads exclude the scope.
- Role rule: `payer` role is **always denied `health`** (billing payer ≠ care recipient viewer).
- Elder/coordinator may revoke; grantee may not grant to self.

Field filtering (`filter_fields`): health scope → {health_notes, category_detail};
schedule scope → {due_at, window_end_at, schedule_label, state}; contact → {phone_masked};
no scope → {id, title, state} only. Meera (helper, schedule-only seed grant) never receives health.

## Concern states

`open → routed → acknowledged → closed`. Routing: description indicates health sharing with a
clinician already scoped → `clinician`, else `coordinator`. Clinical-advice phrasing
("should I take…", dosage, diagnosis requests) is stripped to a routing signal + canned
human-review response with emergency numbers **112 / 108**. Backend never gives advice/triage.

## Service verification states

`incomplete` (missing name/phone/address/hours) → `verified` (all fields + ≥1 source receipt,
with checked_at + expires_at) → re-verification via monitor change events. `sponsored` is an
orthogonal boolean on **partners only**; it cannot set, imply, or rank `verified`.

## Audit chain

Append-only. One entry per transition/grant/revoke/escalation/concern/verification/request-approval.
Hash/signature formula frozen in api-contract.md. Corrections = new entries, never edits
(demo tamper endpoint exists solely to prove detection).
