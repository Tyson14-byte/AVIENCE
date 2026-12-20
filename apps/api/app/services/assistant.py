"""Loop voice/text assistant for the older adult.

Speaks with the patient (the frontend renders the reply bubble and
speaks it with speechSynthesis) and, when needed, alerts other people:
daughter/family, neighbour and the coordinator get simulated-inbox
messages (which also surface as phone pop-ups in the demo), and health
worries become routed concerns for a human. The assistant NEVER gives
medical advice, diagnosis or medication instructions.

AI provider (free tier is enough):
  Set AI_API_KEY (or a provider-specific key) and optionally AI_PROVIDER
  (gemini | groq | openrouter) and AI_MODEL. With no key, deterministic
  offline templates are used and the demo works with zero tokens.
  Intents/actions are always detected locally first, so alerts work
  identically with or without a live model.
"""
from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..agent.guardrails import clinical_intent
from ..audit import append_entry
from ..config import get_settings
from ..db.models import Member, Message, new_id
from ..events import emit
from . import concerns as concerns_svc
from . import demo_clock

log = logging.getLogger("saath.assistant")

EMERGENCY = "112 / 108"

# ---------------------------------------------------------------------------
# Offline templates (en / hi). mr falls back to hi templates in respond().
# ---------------------------------------------------------------------------

T = {
    "greeting": {
        "en": "Hello, I am Helper. How are you feeling today? Have you taken your medicine and gone for your walk?",
        "hi": "नमस्ते, मैं Helper हूँ। आज आप कैसा महसूस कर रहे हैं? क्या आपने दवा ली और सैर की?",
    },
    "medicine_taken": {
        "en": "Wonderful, thank you for confirming. I have told your daughter that your medicine is taken.",
        "hi": "बहुत बढ़िया, पुष्टि करने के लिए धन्यवाद। मैंने आपकी बेटी को बता दिया है कि आपने दवा ले ली है।",
    },
    "exercise_done": {
        "en": "Well done. Movement helps you stay strong. I have noted your exercise today.",
        "hi": "बहुत अच्छा। चलना-फिरना आपको मजबूत रखता है। मैंने आज का आपका व्यायाम नोट कर लिया है।",
    },
    "call_daughter": {
        "en": "Of course. I have messaged your daughter and asked her to call you. Please stay near your phone.",
        "hi": "बिल्कुल। मैंने आपकी बेटी को संदेश भेज दिया है और उनसे आपको कॉल करने को कहा है। कृपया फोन के पास ही रहें।",
    },
    "call_neighbour": {
        "en": "Of course. I have messaged your neighbour and asked them to check on you.",
        "hi": "बिल्कुल। मैंने आपके पड़ोसी को संदेश भेज दिया है और उनसे आपको देखने को कहा है।",
    },
    "emergency": {
        "en": ("I am sorry you feel unwell. I have alerted your daughter, your neighbour and our coordinator. "
               "If this is an emergency, please call 112 or 108 now. A human will review this right away."),
        "hi": ("मुझे खेद है कि आप अस्वस्थ महसूस कर रहे हैं। मैंने आपकी बेटी, आपके पड़ोसी और हमारे समन्वयक को सूचित कर दिया है। "
               "यदि यह आपात स्थिति है, तो कृपया अभी 112 या 108 कॉल करें। कोई व्यक्ति तुरंत इसकी समीक्षा करेगा।"),
    },
    "clinical": {
        "en": ("I cannot advise on medicines or treatment. I have passed this to a human coordinator and your clinic. "
               "If you feel very unwell, please call 112 or 108 now."),
        "hi": ("मैं दवाओं या इलाज पर सलाह नहीं दे सकता। मैंने यह हमारे मानवीय समन्वयक और आपके क्लिनिक को भेज दिया है। "
               "यदि आप बहुत अस्वस्थ महसूस करें, तो कृपया अभी 112 या 108 कॉल करें।"),
    },
    "thanks": {
        "en": "You are welcome. I am always here. Take care, and press the button if you need anything.",
        "hi": "आपका स्वागत है। मैं हमेशा यहाँ हूँ। अपना ख्याल रखिए, और ज़रूरत हो तो बटन दबाइए।",
    },
    "default": {
        "en": ("I have noted that. I can help with your medicines, your walk, or contacting your daughter, "
               "your neighbour or the clinic. What would you like to do?"),
        "hi": ("मैंने नोट कर लिया है। मैं आपकी दवाओं, सैर, या आपकी बेटी, पड़ोसी या क्लिनिक से संपर्क करने में मदद कर सकता हूँ। आप क्या करना चाहेंगे?"),
    },
}


def _any(text: str, words: list[str]) -> bool:
    low = text.lower()
    return any(w in low for w in words)


def detect_intent(message: str) -> str:
    text = message or ""
    if clinical_intent(text) and not _any(text, ["dizzy", "चक्कर", "pain", "दर्द", "fall", "fell", "गिर"]):
        return "clinical"
    if _any(text, ["dizzy", "fainted", "fall", "fell down", "chest pain", "can't breathe",
                   "cannot breathe", "bleeding", "emergency", "help me", "not feeling well",
                   "feel sick", "चक्कर", "दर्द", "गिर गया", "गिर गई", "मदद करो", "साँस"]):
        return "emergency"
    if _any(text, ["call my daughter", "call daughter", "बेटी को कॉल", "बेटी को फोन", "daughter"]):
        return "call_daughter"
    if _any(text, ["call neighbour", "call neighbor", "call dev", "पड़ोसी को कॉल", "पड़ोसी"]):
        return "call_neighbour"
    if _any(text, ["medicine taken", "took my medicine", "took the tablet", "tablet taken",
                  "दवा ली", "दवाई ली", "टेबलेट ली"]):
        return "medicine_taken"
    if _any(text, ["walk done", "exercise done", "went for a walk", "सैर की", "व्यायाम किया", "घूमकर आया"]):
        return "exercise_done"
    if _any(text, ["thank", "धन्यवाद", "शुक्रिया"]):
        return "thanks"
    if _any(text, ["hello", "hi", "namaste", "good morning", "good evening", "हैलो", "नमस्ते", "हाय"]):
        return "greeting"
    return "default"


def _members_by_role(db: Session, circle_id: str, role: str) -> list[Member]:
    return list(db.scalars(select(Member).where(
        Member.circle_id == circle_id, Member.role == role)).all())


def _send(db: Session, recipient: Member, kind: str, text: str) -> dict:
    msg = Message(
        id=new_id("msg"), circle_id=recipient.circle_id,
        recipient_id=recipient.id, commitment_id=None, kind=kind,
        payload={"text": text, "from_agent": True},
        created_at=demo_clock.now(db), delivered_at=demo_clock.now(db))
    db.add(msg)
    db.flush()
    emit(recipient.circle_id, "message.received",
         {"message_id": msg.id, "recipient_id": recipient.id, "kind": kind,
          "commitment_id": None}, at=msg.created_at)
    return {"type": "message", "to_member": recipient.id, "to_label": recipient.name,
            "role": recipient.role, "kind": kind, "text": text}


def _llm_reply(message: str, lang: str) -> str | None:
    settings = get_settings()
    if not settings.ai_api_key:
        return None
    import httpx

    system = (
        "You are Helper, a warm care-coordination voice assistant for an older adult living alone. "
        f"Reply in {'Hindi (Devanagari)' if lang == 'hi' else 'simple English'}, in at most 3 short sentences, "
        "suitable to be spoken aloud. Never diagnose, never advise on medication or dosage, never say someone "
        "is fine. If there are signs of emergency, tell them to call 112 or 108 now. Other people (daughter, "
        "neighbour, coordinator) are being alerted separately by the system."
    )
    provider = settings.ai_provider
    if provider == "qwen":  # Qwen free models run via OpenRouter
        provider = "openrouter"
    try:
        if provider == "groq":
            model = settings.ai_model or "llama-3.3-70b-versatile"
            resp = httpx.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.ai_api_key}"},
                json={"model": model,
                      "messages": [{"role": "system", "content": system},
                                   {"role": "user", "content": message}]},
                timeout=20)
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"].strip() or None
        if provider == "openrouter":
            model = settings.ai_model or "qwen/qwen-2.5-72b-instruct:free"
            resp = httpx.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.ai_api_key}"},
                json={"model": model,
                      "messages": [{"role": "system", "content": system},
                                   {"role": "user", "content": message}]},
                timeout=20)
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"].strip() or None
        # Default: Google Gemini (free AI Studio key)
        model = settings.ai_model or "gemini-2.5-flash"
        resp = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            params={"key": settings.ai_api_key},
            json={"systemInstruction": {"parts": [{"text": system}]},
                  "contents": [{"parts": [{"text": message}]}]},
            timeout=20)
        resp.raise_for_status()
        parts = resp.json()["candidates"][0]["content"]["parts"]
        return "".join(p.get("text", "") for p in parts).strip() or None
    except Exception as e:  # provider down/rate-limited: templates still work
        log.warning("AI provider %s failed, using offline templates: %s", provider, e)
        return None


def respond(db: Session, actor: Member, message: str, lang: str = "en") -> dict:
    lang = "hi" if lang in ("hi", "mr") else "en"
    intent = detect_intent(message)
    actions: list[dict] = []

    family = _members_by_role(db, actor.circle_id, "family")
    helpers = _members_by_role(db, actor.circle_id, "helper")
    coordinators = _members_by_role(db, actor.circle_id, "coordinator")

    if intent == "clinical":
        concern = concerns_svc.create(db, actor, message)
        for m in family + helpers[:1] + coordinators:
            actions.append(_send(db, m, "escalation",
                                 "Loop: a health question was passed to the clinic/coordinator for review."))
        reply = T["clinical"][lang]
        return {"reply": reply, "intent": intent, "provider": "template",
                "concern_id": concern.id, "actions": actions}

    if intent == "emergency":
        concern = concerns_svc.create(db, actor, message)
        for m in family + helpers[:1] + coordinators:
            actions.append(_send(db, m, "escalation",
                                 f"Loop alert: the older adult says they need help urgently. Please check now. Emergency numbers {EMERGENCY}."))
        reply = T["emergency"][lang]
        return {"reply": reply, "intent": intent, "provider": "template",
                "concern_id": concern.id, "actions": actions}

    if intent == "call_daughter":
        for m in family:
            actions.append(_send(db, m, "reminder", "Loop: please call — the older adult asked to speak with you."))
    elif intent == "call_neighbour":
        for m in helpers[:1]:
            actions.append(_send(db, m, "ask_backup", "Loop: please check on the older adult — they asked for you."))
    elif intent == "medicine_taken":
        for m in family:
            actions.append(_send(db, m, "digest", "Loop: medicine taken confirmed by the older adult."))
    elif intent == "exercise_done":
        for m in family:
            actions.append(_send(db, m, "digest", "Loop: exercise/walk done today, confirmed by the older adult."))

    llm = _llm_reply(message, lang)
    reply = llm or T[intent][lang]
    append_entry(db, circle_id=actor.circle_id, actor_id=actor.id,
                 action="agent.chat", entity_type="agent", entity_id=actor.id,
                 payload={"intent": intent, "provider": "llm" if llm else "template"},
                 timestamp=demo_clock.now(db))
    return {"reply": reply, "intent": intent,
            "provider": "llm" if llm else "template", "actions": actions}
