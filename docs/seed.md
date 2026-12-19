# Saath Seed Scenario — FROZEN v1 (H1)

Reset = drop + recreate DB, reseed identical rows, clock to **2026-12-19T08:00:00+05:30**.
Reset twice ⇒ identical counts and identical audit hashes (deterministic seed).

## Circle

`c1` — "Iyer family circle", Kothrud, Pune.

## Members (frozen IDs — appear in contract responses)

| ID | Name | Role | Notes |
|---|---|---|---|
| m_iyer | Sharada Iyer, 78 | elder (grantor/principal) | lives alone, Kothrud |
| m_ananya | Ananya Iyer | family (daughter, payer-in-narrative; role=family) | Bengaluru; gets schedule/status, health only if granted |
| m_rao | Mohan Rao | helper (neighbour) | primary owner for most commitments |
| m_meera | Meera Joshi | helper (paid aide) | schedule scope only — **never health** |
| m_coord | R. Coordinator | coordinator | human desk; owns L1/L2 |

## Consent grants (seeded, from m_iyer)

- → m_rao: `schedule` + `contact` (no health)
- → m_meera: `schedule` only
- → m_ananya: `schedule` + (`health` granted later in scenario beat 4, then revoked beat 5)
- → m_coord: `schedule` + `contact` (health only via concern routing)

## Commitments (seeded)

| ID | Title | Owner | Backup | Window (19 Dec 2026) | Urgent | Beat |
|---|---|---|---|---|---|---|
| k_medam | Morning medicines prompt — confirm taken | m_rao | m_meera | 08:30–09:00 | false | accepted at seed; completable |
| k_visit | Home visit & lunch check-in | m_rao | m_meera | 12:00–13:00 | false | **the missed-visit beat**: never checked in → unconfirmed → follow_up → backup → L1 → L2 |
| k_pharmacy | Pharmacy refill pickup (Apollo, Kothrud) | m_meera | m_rao | 16:00–17:30 | false | links Care Graph service; completed by Meera |
| k_call | Evening call with Ananya | m_ananya | m_coord | 19:00–19:30 | true | accepted; demonstrates urgent path |

Health note on k_visit (server-side only): "Post-walksteadiness check; BP tablet after lunch per prescription." Meera's payload must never contain it.

## Partners (seeded) & services

Partners: `p_medplus` (MedPlus, pharmacy, verified, not sponsored),
`p_apollo` (Apollo Pharmacy Kothrud, verified, **sponsored=true with disclosure "Sponsored — verification independent"**),
`p_physio` (Kothrud Physiotherapy, verified=false → `incomplete` until fields completed via monitor beat).

Services (seeded snapshots labelled `fallback:true` until a live Olostep key verifies them):
Apollo Pharmacy Kothrud (pharmacy), MedPlus Kothrud (pharmacy), Kothrud Physio Clinic (physio, incomplete),
GP Clinic listing Kothrud (clinic), Manipal Hospitals nearest to Kothrud (hospital, emergency 24x7).

Health tracker (seeded for the elder, `m_iyer`): morning medicine taken, lunch medicine scheduled,
morning walk taken, physio exercises scheduled.

## Scenario beats (eval drives these)

1. Reset → clock 08:00; k_visit owner m_rao accepts (pre-seeded accepted).
2. Advance past 13:00+15 → k_visit `unconfirmed → follow_up`; owner reminded (message rows exist).
3. Advance +30 → backup m_meera paged (message to Meera has **no health fields**).
4. Advance +45 → `escalated_l1`; +90 → `escalated_l2`; coordinator queue shows it.
5. m_meera completes k_visit late via check_in → `completed, late=true`; chain still has no auto-complete anywhere.
6. Consent beat: grant m_ananya health → her care view shows health_notes; revoke → next call excludes it (`FORBIDDEN_SCOPE`/filtered).
7. Care Graph beat: discover pharmacy/Kothrud returns ≥2 services with source receipts (fallback-labelled without key); monitor check on physio emits change_event; partner click logged with zero PHI.
8. Audit beat: verify passes; tamper seq N in a copy → verifier reports broken_at == N.

## Determinism

Fixed IDs, fixed timestamps, fixed seed audit payloads ⇒ identical `entry_hash` sequence on every reset.
