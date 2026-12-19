"""Seeded demo snapshots used when no Olostep key is configured.

These are FIXTURES for the hackathon demo (labelled fallback=true, source=demo_fixture)
— not verified real-world facts. A live scrape replaces them and sets verified.
"""
from __future__ import annotations

SNAPSHOTS = [
    {
        "id": "svc_apollo_kothrud",
        "category": "pharmacy",
        "name": "Apollo Pharmacy — Kothrud",
        "locality": "Kothrud, Pune",
        "phone": "+91-20-6655-0101",
        "address": "Paud Road, Kothrud, Pune (demo fixture)",
        "hours": "Open 09:00-21:00",
        "url": "https://www.apollopharmacy.in/",
        "excerpt": "Apollo Pharmacy store page (demo snapshot): Kothrud, Pune. "
                   "Open 09:00-21:00. Phone +91-20-6655-0101.",
    },
    {
        "id": "svc_medplus_kothrud",
        "category": "pharmacy",
        "name": "MedPlus — Kothrud",
        "locality": "Kothrud, Pune",
        "phone": "+91-20-6655-0102",
        "address": "Karve Road, Kothrud, Pune (demo fixture)",
        "hours": "Open 08:00-22:00",
        "url": "https://www.medplus.in/",
        "excerpt": "MedPlus store page (demo snapshot): Kothrud, Pune. "
                   "Open 08:00-22:00. Phone +91-20-6655-0102.",
    },
    {
        "id": "svc_practo_kothrud",
        "category": "clinic",
        "name": "GP Clinic listing — Kothrud (Practo)",
        "locality": "Kothrud, Pune",
        "phone": "+91-20-4890-0103",
        "address": "Paud Road, Kothrud, Pune (demo fixture)",
        "hours": "Open 10:00-20:00",
        "url": "https://www.practo.com/",
        "excerpt": "GP clinic listing (demo snapshot): Kothrud, Pune. "
                   "Open 10:00-20:00. Phone +91-20-4890-0103.",
    },
    {
        "id": "svc_manipal_kothrud",
        "category": "hospital",
        "name": "Manipal Hospitals — nearest to Kothrud",
        "locality": "Kothrud, Pune",
        "phone": "+91-20-4890-0104",
        "address": "Baner, Pune, near Kothrud (demo fixture)",
        "hours": "Emergency open 24x7",
        "url": "https://www.manipalhospitals.com/",
        "excerpt": "Hospital listing (demo snapshot): emergency department open 24x7, "
                   "serving Kothrud, Pune. Phone +91-20-4890-0104.",
    },
    {
        "id": "svc_physio_kothrud",
        "category": "physio",
        "name": "Kothrud Physio Clinic",
        "locality": "Kothrud, Pune",
        "phone": "",  # incomplete until monitor/live verification completes it
        "address": "Kothrud, Pune (demo fixture)",
        "hours": "",
        "url": "https://www.1mg.com/",
        "excerpt": "Physio clinic listing (demo snapshot): Kothrud, Pune. Phone and hours pending verification.",
    },
]
