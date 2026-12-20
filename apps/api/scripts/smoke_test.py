"""End-to-end contract smoke test (docs/api-contract.md + docs/seed.md beats).

Usage:  python3 scripts/smoke_test.py [base_url]     (default http://127.0.0.1:8000)
Exits non-zero if any check fails. Resets the demo DB first, so it is safe
to re-run repeatedly against a demo-mode server.
"""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000").rstrip("/")
passed = failed = 0


def call(method, path, body=None, member=None, cookie=None, params=""):
    url = BASE + path + params
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    if data:
        req.add_header("Content-Type", "application/json")
    if member:
        req.add_header("X-Member-Id", member)
    if cookie:
        req.add_header("Cookie", cookie)
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read() or b"{}"), r.headers
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw or b"{}"), e.headers
        except Exception:
            return e.code, {"raw": raw.decode("utf-8", "replace")}, e.headers


def check(name, cond, extra=""):
    global passed, failed
    if cond:
        passed += 1
        print(f"PASS  {name}")
    else:
        failed += 1
        print(f"FAIL  {name}  {extra}")


# --- health / auth -------------------------------------------------------
s, b, _ = call("GET", "/api/health")
check("health ok + demo clock", s == 200 and b.get("status") == "ok" and b.get("clock") == "2026-12-19T08:00:00+05:30", f"{s} {b}")
s, b, _ = call("GET", "/api/session/me")
check("unauthenticated /session/me -> 401 shape", s == 401 and b.get("error", {}).get("code") == "UNAUTHENTICATED", f"{s} {b}")
s, b, h = call("POST", "/api/session/switch", {"member_id": "m_rao"})
cookie = (h.get("Set-Cookie") or "").split(";")[0]
check("session switch sets cookie + member", s == 200 and b.get("member", {}).get("id") == "m_rao" and cookie.startswith("saath_actor="), f"{s} {b} {h.get('Set-Cookie')}")
s, b, _ = call("GET", "/api/session/me", cookie=cookie)
check("cookie auth works", s == 200 and b.get("id") == "m_rao", f"{s} {b}")
s, b, _ = call("GET", "/api/session/me", member="m_meera", cookie=cookie)
check("header wins over cookie", s == 200 and b.get("id") == "m_meera", f"{s} {b}")

# --- reset + seed ---------------------------------------------------------
s, b, _ = call("POST", "/api/demo/reset", {})
check("reset deterministic counts", s == 200 and b["counts"]["members"] == 5 and b["counts"]["commitments"] == 4 and b["counts"]["consents"] == 6, f"{s} {b}")
s, b, _ = call("GET", "/api/members", member="m_coord", params="?circle_id=c1")
check("members seeded ids/roles", s == 200 and [m["id"] for m in b["members"]] == ["m_iyer", "m_ananya", "m_rao", "m_meera", "m_coord"], f"{s} {b}")
s, b, _ = call("GET", "/api/circles/c1", member="m_coord")
check("circle c1", s == 200 and b.get("name") == "Iyer family circle", f"{s} {b}")
s, b, _ = call("GET", "/api/commitments/k_visit", member="m_meera")
check("meera view: no health_notes", s == 200 and "health_notes" not in b, f"{s} {b}")
s, b, _ = call("GET", "/api/commitments/k_visit", member="m_iyer")
check("elder base view: health_notes excluded", s == 200 and "health_notes" not in b, f"{s} {b}")
s, b, _ = call("GET", "/api/commitments/k_visit", member="m_iyer", params="?view=care")
check("elder care view: health_notes present", s == 200 and "BP tablet" in b.get("health_notes", ""), f"{s} {b}")
s, b, _ = call("GET", "/api/commitments/k_visit", member="m_meera", params="?view=care")
check("meera care view: no health_notes without scope", s == 200 and "health_notes" not in b, f"{s} {b}")
s, b, _ = call("GET", "/api/commitments/k_pharmacy", member="m_meera")
check("pharmacy starts proposed", s == 200 and b.get("state") == "proposed", f"{s} {b}")

# --- commitment lifecycle + decline ripple --------------------------------
s, b, _ = call("POST", "/api/commitments", {
    "title": "Water the plants", "owner_id": "m_rao", "backup_id": "m_meera",
    "due_at": "2026-12-19T10:00:00+05:30", "window_end_at": "2026-12-19T11:00:00+05:30"}, member="m_coord")
new_id = b.get("id")
check("create commitment (proposed)", s == 200 and b.get("state") == "proposed", f"{s} {b}")
s, b, _ = call("POST", f"/api/commitments/{new_id}/check-in", {"evidence": "x"}, member="m_rao")
check("check_in from proposed rejected 409", s == 409 and b.get("error", {}).get("code") == "INVALID_TRANSITION", f"{s} {b}")
s, b, _ = call("POST", f"/api/commitments/{new_id}/accept", {}, member="m_meera")
check("accept by non-owner rejected", s == 409, f"{s} {b}")
s, b, _ = call("POST", f"/api/commitments/{new_id}/transition", {"action": "accept"}, member="m_rao")
check("accept by owner", s == 200 and b.get("state") == "accepted", f"{s} {b}")
s, b, _ = call("POST", f"/api/commitments/{new_id}/check-in", {"evidence": "photo:plants"}, member="m_coord")
check("check_in by coordinator rejected (no auto-complete)", s == 409, f"{s} {b}")
s, b, _ = call("POST", f"/api/commitments/{new_id}/check-in", {"evidence": "photo:plants"}, member="m_rao")
check("check_in by owner completes", s == 200 and b.get("state") == "completed" and b.get("completed_by") == "m_rao", f"{s} {b}")
s, b, _ = call("GET", f"/api/commitments/{new_id}/events", member="m_rao")
check("commitment events recorded", s == 200 and len(b.get("events", [])) >= 3, f"{s} {b}")

s, b, _ = call("POST", "/api/commitments", {
    "title": "Collect post", "owner_id": "m_rao", "backup_id": "m_meera",
    "due_at": "2026-12-19T10:00:00+05:30", "window_end_at": "2026-12-19T11:00:00+05:30"}, member="m_coord")
decline_id = b.get("id")
s, b, _ = call("POST", f"/api/commitments/{decline_id}/decline", {}, member="m_rao")
s2, b2, _ = call("GET", "/api/messages", member="m_meera", params="?member_id=m_meera")
check("decline pages backup (ask_backup message)", s == 200 and any(m["kind"] == "ask_backup" for m in b2.get("messages", [])), f"{s} {b} {b2}")

# --- consent grant/revoke (live) -------------------------------------------
s, b, _ = call("GET", "/api/visibility", member="m_meera", params="?member_id=m_meera")
check("meera visibility schedule-only", s == 200 and b["scopes"].get("schedule") is True and b["scopes"].get("health") is False, f"{s} {b}")
s, b, _ = call("POST", "/api/consents", {"grantee_id": "m_ananya", "scope": "health"}, member="m_rao")
check("grant by non-elder forbidden", s == 403, f"{s} {b}")
s, b, _ = call("POST", "/api/consents", {"grantee_id": "m_ananya", "scope": "health"}, member="m_iyer")
grant_id = b.get("id")
s2, b2, _ = call("GET", "/api/commitments/k_visit", member="m_ananya")
check("ananya base view after grant: health_notes excluded", s2 == 200 and "health_notes" not in b2, f"{s2} {b2}")
s2, b2, _ = call("GET", "/api/commitments/k_visit", member="m_ananya", params="?view=care")
check("ananya care view sees health after grant", s2 == 200 and "health_notes" in b2, f"{s2} {b2}")
s, b, _ = call("POST", f"/api/consents/{grant_id}/revoke", {}, member="m_iyer")
s2, b2, _ = call("GET", "/api/commitments/k_visit", member="m_ananya", params="?view=care")
check("revoke effective next call", s == 200 and b.get("status") == "revoked" and "health_notes" not in b2, f"{s} {b} {b2}")

# --- concerns ---------------------------------------------------------------
s, b, _ = call("POST", "/api/concerns", {"description": "should I take 2 mg more, what is the dosage?"}, member="m_rao")
check("clinical concern stripped + emergency numbers", s == 200 and b.get("emergency_numbers") == ["112", "108"] and "dosage" not in json.dumps(b).lower(), f"{s} {b}")
concern_id = b.get("id")
s, b, _ = call("POST", f"/api/concerns/{concern_id}/acknowledge", {}, member="m_rao")
check("acknowledge by non-coordinator forbidden", s == 403, f"{s} {b}")
s, b, _ = call("POST", f"/api/concerns/{concern_id}/acknowledge", {}, member="m_coord")
check("acknowledge by coordinator", s == 200 and b.get("status") == "acknowledged", f"{s} {b}")
s, b, _ = call("POST", f"/api/concerns/{concern_id}/close", {}, member="m_coord")
check("close by coordinator", s == 200 and b.get("status") == "closed", f"{s} {b}")

# --- escalation ladder beats ------------------------------------------------
call("POST", "/api/demo/reset", {})
s, b, _ = call("POST", "/api/demo/advance", {"minutes": 345}, member="m_coord")  # 13:45 = window+45
s2, b2, _ = call("GET", "/api/commitments/k_visit", member="m_coord")
check("advance +45 cascades k_visit to escalated_l1", s2 == 200 and b2.get("state") == "escalated_l1", f"{b} {b2}")
s3, b3, _ = call("GET", "/api/messages", member="m_meera", params="?member_id=m_meera")
dump = json.dumps(b3)
check("backup paged, payload has NO health fields", any(m["kind"] == "ask_backup" for m in b3.get("messages", [])) and "BP tablet" not in dump and "health_notes" not in dump, dump[:400])
ask_texts = [m.get("payload", {}).get("text", "") for m in b3.get("messages", []) if m["kind"] == "ask_backup"]
check("backup message carries nearby pharmacy (Olostep fallback)", any("Nearby pharmacy" in t and "Apollo" in t for t in ask_texts), str(ask_texts)[:300])
call("POST", "/api/demo/advance", {"minutes": 45}, member="m_coord")  # 14:30 = window+90
s2, b2, _ = call("GET", "/api/commitments/k_visit", member="m_coord")
check("advance +90 -> escalated_l2", b2.get("state") == "escalated_l2", f"{b2}")
s, b, _ = call("POST", "/api/commitments/k_visit/check-in", {"evidence": "photo:visit"}, member="m_meera")
check("backup completes late (late=true)", s == 200 and b.get("state") == "completed" and b.get("late") is True, f"{s} {b}")

# --- care graph / olostep ----------------------------------------------------
call("POST", "/api/demo/reset", {})
s, b, _ = call("POST", "/api/care-graph/discover", {"category": "pharmacy", "locality": "Kothrud, Pune"}, member="m_coord")
check("discover pharmacy fallback-labelled with receipts", s == 200 and b.get("fallback") is True and len(b.get("services", [])) >= 2 and all(sv.get("sources") for sv in b["services"]), f"{s} {str(b)[:300]}")
s, b, _ = call("GET", "/api/care-graph/services", member="m_coord", params="?category=pharmacy")
check("list services filter", s == 200 and len(b.get("services", [])) >= 2, f"{s} {b}")
s, b, _ = call("GET", "/api/services/svc_apollo_kothrud", member="m_coord")
check("service detail + facts receipt", s == 200 and len(b.get("facts", [])) >= 1, f"{s} {b}")
s, b, _ = call("GET", "/api/services/nope", member="m_coord")
check("unknown service -> 404 shape (not 500)", s == 404 and b.get("error", {}).get("code") == "NOT_FOUND", f"{s} {b}")
s, b, _ = call("POST", "/api/olostep/scrape", {"url": "https://www.1mg.com/"}, member="m_coord")
check("scrape allowlisted (fallback snapshot)", s == 200 and b.get("fallback") is True, f"{s} {b}")
s, b, _ = call("POST", "/api/olostep/scrape", {"url": "https://evil.example.com/x"}, member="m_coord")
check("scrape off-allowlist -> DOMAIN_NOT_ALLOWED", s == 422 and b.get("error", {}).get("code") == "DOMAIN_NOT_ALLOWED", f"{s} {b}")
s, b, _ = call("POST", "/api/olostep/scrape", {"url": "https://www.1mg.com/?q=Mr+Rao+9876543210"}, member="m_coord")
check("scrape PII url -> PII_REJECTED", s == 422 and b.get("error", {}).get("code") == "PII_REJECTED", f"{s} {b}")
s, b, _ = call("GET", "/api/olostep/calls", member="m_coord")
check("olostep calls logged (search estimate 15)", s == 200 and any(c["op"] == "search" and c["credits_estimate"] == 15 for c in b.get("calls", [])), f"{s} {b}")
s, b, _ = call("GET", "/api/care-graph/metrics", member="m_coord")
check("care-graph metrics", s == 200 and b.get("services", 0) >= 3, f"{s} {b}")

# --- monitors + webhook -------------------------------------------------------
s, b, _ = call("POST", "/api/monitors", {"service_id": "svc_physio_kothrud"}, member="m_coord")
mon_id = b.get("id")
check("create monitor (local)", s == 200 and b.get("status") == "local", f"{s} {b}")
s, b, _ = call("POST", f"/api/monitors/{mon_id}/check", {}, member="m_coord")
check("manual monitor check", s == 200 and "changed" in b, f"{s} {b}")
s, b, _ = call("POST", "/api/webhooks/olostep", {"monitor_id": mon_id, "changed": True, "content_hash": "abc123"}, params="?token=WRONG")
check("webhook bad token -> 401", s == 401 and b.get("error", {}).get("code") == "WEBHOOK_BAD_TOKEN", f"{s} {b}")
s, b, _ = call("POST", "/api/webhooks/olostep", {"monitor_id": mon_id, "changed": True, "content_hash": "abc123", "summary": "hours changed"}, params="?token=demo-webhook-token")
check("webhook good token -> ok + change event", s == 200 and b.get("ok") is True and b.get("changed") is True, f"{s} {b}")
s, b, _ = call("POST", "/api/monitors/nope/check", {}, member="m_coord")
check("unknown monitor check -> 404 (not 500)", s == 404, f"{s} {b}")

# --- partners / service requests ---------------------------------------------
s, b, _ = call("GET", "/api/partners", member="m_coord", params="?sponsored=true")
check("sponsored partner disclosure, firewall intact", s == 200 and len(b.get("partners", [])) == 1 and b["partners"][0]["id"] == "p_apollo" and b["partners"][0]["verified"] is True, f"{s} {b}")
s, b, _ = call("POST", "/api/partners/p_apollo/click", {"context": "care_graph", "commitment_id": "k_pharmacy"}, member="m_rao")
check("partner click logged", s == 200 and b.get("logged") is True, f"{s} {b}")
s, b, _ = call("POST", "/api/partners/p_apollo/click", {"context": "care_graph", "health_notes": "BP"}, member="m_rao")
check("partner click with PHI key rejected", s == 422 and b.get("error", {}).get("code") == "PII_REJECTED", f"{s} {b}")
s, b, _ = call("POST", "/api/service-requests", {"service_id": "svc_apollo_kothrud", "commitment_id": "k_pharmacy", "note": "pickup"}, member="m_rao")
req_id = b.get("id")
check("service request pending", s == 200 and b.get("status") == "pending" and b.get("approved_by") is None, f"{s} {b}")
s, b, _ = call("POST", f"/api/service-requests/{req_id}/approve", {}, member="m_rao")
check("approve by helper forbidden", s == 403, f"{s} {b}")
s, b, _ = call("POST", f"/api/service-requests/{req_id}/approve", {}, member="m_coord")
check("approve by coordinator sets approved_by", s == 200 and b.get("approved_by") == "m_coord", f"{s} {b}")

# --- health tracker (medicine + exercise, health-scope gated) -----------------
s, b, _ = call("GET", "/api/health-tracker", member="m_iyer", params="?member_id=m_iyer")
check("health tracker for elder: 4 entries, medicine+exercise summary", s == 200 and len(b.get("entries", [])) == 4 and b["summary"]["medicine_taken"] == 1 and b["summary"]["exercise_total"] == 2, f"{s} {b}")
s, b, _ = call("GET", "/api/health-tracker", member="m_meera", params="?member_id=m_iyer")
check("health tracker blocked without health scope", s == 403 and b.get("error", {}).get("code") == "FORBIDDEN_SCOPE", f"{s} {b}")
s, b, _ = call("POST", "/api/health-tracker/ht_med_1300/check-in", {}, member="m_iyer")
check("elder checks in lunch medicine", s == 200 and b.get("status") == "taken" and b.get("confirmed_by") == "m_iyer", f"{s} {b}")
s, b, _ = call("POST", "/api/health-tracker/ht_med_1300/check-in", {}, member="m_iyer")
check("double check-in rejected 409", s == 409, f"{s} {b}")
s, b, _ = call("POST", "/api/care-graph/discover", {"category": "clinic", "locality": "Kothrud, Pune"}, member="m_coord")
check("discover clinic returns a listing (doctor)", s == 200 and len(b.get("services", [])) >= 1, f"{s} {str(b)[:200]}")
s, b, _ = call("POST", "/api/care-graph/discover", {"category": "hospital", "locality": "Kothrud, Pune"}, member="m_coord")
check("discover hospital returns a listing (emergency)", s == 200 and len(b.get("services", [])) >= 1, f"{s} {str(b)[:200]}")

# --- current care details (medicines, prescription, doctor, hospital) ----------
s, b, _ = call("GET", "/api/care-details", member="m_iyer")
check("care details for elder: medicines + prescription", s == 200 and len(b.get("medicines", [])) >= 1 and "Dr. Nair" in b.get("prescription", {}).get("summary", ""), f"{s} {b}")
check("care details: doctor + hospital with phones", b.get("doctor", {}).get("id") == "svc_practo_kothrud" and bool(b.get("doctor", {}).get("phone")) and b.get("hospital", {}).get("id") == "svc_manipal_kothrud", f"{b.get('doctor')} {b.get('hospital')}")
s, b, _ = call("GET", "/api/care-details", member="m_meera")
check("care details blocked without health scope", s == 403 and b.get("error", {}).get("code") == "FORBIDDEN_SCOPE", f"{s} {b}")

# --- AI agent (offline templates; no token needed) ---------------------------
s, b, _ = call("POST", "/api/agent/chat", {"message": "I took my medicine", "lang": "en"}, member="m_iyer")
check("agent medicine intent alerts daughter", s == 200 and b.get("intent") == "medicine_taken" and any(a.get("to_member") == "m_ananya" for a in b.get("actions", [])), f"{s} {b}")
s, b, _ = call("GET", "/api/messages", member="m_ananya", params="?member_id=m_ananya")
check("daughter inbox has medicine confirmation", s == 200 and "medicine taken confirmed" in json.dumps(b).lower(), f"{s} {str(b)[:200]}")
s, b, _ = call("POST", "/api/agent/chat", {"message": "I feel dizzy, please help", "lang": "en"}, member="m_iyer")
emg_concern = b.get("concern_id")
check("agent emergency: 112 reply + concern created", s == 200 and "112" in b.get("reply", "") and bool(emg_concern), f"{s} {b}")
s, b, _ = call("GET", "/api/concerns", member="m_coord")
check("coordinator sees agent concern", s == 200 and emg_concern in json.dumps(b), f"{s} {str(b)[:200]}")
s, b, _ = call("POST", "/api/agent/chat", {"message": "hello"}, member=None)
check("agent chat unauthenticated -> 401", s == 401, f"{s} {b}")

s, b, _ = call("POST", "/api/agent/chat", {"message": "hello", "lang": "en"}, member="m_iyer")
check("agent greeting names Helper", s == 200 and "Helper" in b.get("reply", ""), f"{s} {b}")

# --- audit ---------------------------------------------------------------------
s, b, _ = call("POST", "/api/audit/verify", {}, member="m_coord")
check("audit chain verifies", s == 200 and b.get("valid") is True, f"{s} {b}")
s, b, _ = call("GET", "/api/audit", member="m_coord", params="?limit=100")
first_seq = b["entries"][1]["seq"] if len(b.get("entries", [])) > 1 else 2
check("audit entries listed", s == 200 and len(b.get("entries", [])) >= 5, f"{s} {str(b)[:200]}")
s, b, _ = call("POST", "/api/demo/tamper-audit", {"seq": first_seq})
check("tamper detected at seq", s == 200 and b.get("valid") is False and b.get("broken_at") == first_seq, f"{s} {b}")
call("POST", "/api/demo/reset", {})
s, b, _ = call("POST", "/api/audit/verify", {}, member="m_coord")
check("reset restores valid chain", s == 200 and b.get("valid") is True, f"{s} {b}")

# --- contact ---------------------------------------------------------------------
s, b, _ = call("POST", "/api/contact", {"name": "Test", "email": "not-an-email", "message": "hi"})
check("contact invalid email -> VALIDATION shape", s == 422 and b.get("error", {}).get("code") == "VALIDATION", f"{s} {b}")
s, b, _ = call("POST", "/api/contact", {"name": "Test", "email": "test@example.com", "message": "hello"})
check("contact received", s == 200 and b.get("received") is True, f"{s} {b}")

print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
