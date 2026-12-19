/* ============================================================
   Loop — scenario data
   ============================================================ */
window.LOOP_DATA = (function () {
  "use strict";

  var DAYS = ["Mon", "Tue", "Wed"];

  var PEOPLE = [
    { id: "daughter", name: "Priya", role: "Daughter", initials: "PR", purpose: "Care coordination", note: "Travelling this week" },
    { id: "neighbour", name: "Dev", role: "Neighbour", initials: "DV", purpose: "Practical help", note: "Agreed to visit" },
    { id: "doctor", name: "Dr. Nair", role: "GP", initials: "DN", purpose: "Clinical care", note: "Mr Rao’s doctor" }
  ];

  var FIELDS = [
    { id: "checkins", label: "Check-in status", desc: "Missed calls and last confirmed contact", icon: "phone" },
    { id: "visits", label: "Visit tasks", desc: "Who promised what, and whether it happened", icon: "check" },
    { id: "hours", label: "Visiting hours", desc: "When it is okay to drop by", icon: "clock" },
    { id: "health", label: "Health notes", desc: "Conditions and recent observations", icon: "heart" },
    { id: "meds", label: "Medicines", desc: "Prescriptions and times", icon: "pill" },
    { id: "location", label: "Home & key", desc: "Address and spare-key holder", icon: "home" }
  ];

  var DEFAULT_CONSENT = {
    daughter: { checkins: true, visits: true, hours: true, health: true, meds: true, location: true },
    neighbour: { checkins: true, visits: true, hours: true, health: false, meds: false, location: false },
    doctor: { checkins: true, visits: true, hours: false, health: true, meds: true, location: false }
  };

  var ROLE_INFO = {
    rao: { name: "Mr Rao", sub: "72 · lives alone", initials: "MR", note: "You see everything. You choose what others see." },
    daughter: { name: "Priya", sub: "Daughter · travelling", initials: "PR", note: "Authorised family contact." },
    neighbour: { name: "Dev", sub: "Neighbour · practical help", initials: "DV", note: "Helps with visits and errands." },
    doctor: { name: "Dr. Nair", sub: "GP · clinical care", initials: "DN", note: "Handles clinical decisions." }
  };

  var ACTORS = {
    system: { name: "System", initials: "SYS" },
    loop: { name: "Loop", initials: "LP" },
    daughter: { name: "Priya · daughter", initials: "PR" },
    neighbour: { name: "Dev · neighbour", initials: "DV" },
    nurse: { name: "Nurse · clinic", initials: "RN" },
    friend: { name: "Ravi · family friend", initials: "RV" },
    rao: { name: "Mr Rao", initials: "MR" }
  };

  var FIELD_VALUES = {
    hours: "9–11am and 4–6pm. Please call before coming.",
    health: "Mild hypertension. Last BP 138/86 (Dr. Nair, 12 Nov).",
    meds: "Amlodipine 5 mg at 8am — prescribed by Dr. Nair.",
    location: "Flat 3B, Rose Court. Spare key with Dev."
  };

  var LOOP_STEPS = [
    {
      day: 0, time: "08:15", title: "Morning call missed",
      feed: [{ actor: "system", text: "Morning call to Mr Rao — no answer.", tone: "warn" }],
      missed: 1, concern: 0,
      reason: "One missed call. Watching, not worrying yet.",
      visitLine: "No visit scheduled."
    },
    {
      day: 1, time: "08:15", title: "Second call missed",
      feed: [
        { actor: "system", text: "Second morning call — no answer.", tone: "warn" },
        { actor: "loop", kind: "reason", text: "Two of two calls missed. No human has confirmed Mr Rao is okay since Sunday. Time to ask one specific person — not the group." }
      ],
      missed: 2, concern: 1,
      reason: "2 of 2 calls missed. No confirmed contact since Sunday."
    },
    {
      day: 1, time: "08:40", title: "A specific ask",
      feed: [{ actor: "loop", text: "Morning, Dev. Mr Rao has missed two calls. Can you visit today before 6pm? Yes or no." }],
      tasks: [{ id: "visit", title: "Visit Mr Rao", owner: "Dev · neighbour", due: "Tue 18:00", status: "awaiting", note: "Waiting for a yes or no. A “maybe” will not be recorded as a commitment." }],
      visitLine: "Visit requested from neighbour — awaiting a yes or no.",
      concern: 1,
      reason: "One named person has been asked. Waiting for a clear answer."
    },
    {
      day: 1, time: "08:42", title: "“I’ll try” is not a yes",
      feed: [
        { actor: "neighbour", text: "I’ll try to drop by after lunch." },
        { actor: "loop", text: "Thanks. I need a clear yes or no so it doesn’t get lost — will you visit before 6pm?" }
      ],
      concern: 1,
      reason: "A “maybe” is recorded as unanswered, not as a plan."
    },
    {
      day: 1, time: "08:43", title: "Commitment recorded",
      feed: [
        { actor: "neighbour", text: "Yes — before 6." },
        { actor: "loop", text: "Locked in: Dev, visit by 6pm. I’ll check back at 6:15.", tone: "good" }
      ],
      tasks: [{ id: "visit", status: "promised", note: "One owner, one deadline. Promised — not yet confirmed." }],
      visitLine: "Neighbour visit promised for Tue 6pm — not yet confirmed.",
      concern: 1,
      reason: "A promise now has a name and a deadline. Still no proof."
    },
    {
      day: 1, time: "18:15", title: "Follow-up: did it happen?",
      feed: [
        { actor: "loop", text: "Dev, did you manage the visit? Yes / No / Reschedule." },
        { actor: "system", text: "No reply yet.", tone: "warn" }
      ],
      tasks: [{ id: "visit", status: "unconfirmed", note: "Due at 18:00. No confirmation from the owner." }],
      concern: 2,
      reason: "The deadline has passed and the visit is unconfirmed."
    },
    {
      day: 2, time: "08:10", title: "Second follow-up",
      feed: [
        { actor: "loop", text: "Checking again: did you visit yesterday? I need to close this loop." },
        { actor: "system", text: "Still no confirmation. A promise is not proof.", tone: "alert" }
      ],
      tasks: [{ id: "visit", status: "overdue", note: "Overdue. Unconfirmed 14 hours after the deadline." }],
      concern: 2,
      reason: "Still unconfirmed. The promise is now overdue."
    },
    {
      day: 2, time: "08:20", title: "Connect the dots",
      feed: [
        { actor: "loop", kind: "reason", text: "2 missed calls + 1 unconfirmed visit + daughter travelling + no confirmed contact since Sunday. This is a pattern, not a scheduling problem." },
        { actor: "loop", text: "Escalating to Priya — the authorised contact. Sharing schedule and visit status only; health notes withheld.", tone: "alert" }
      ],
      concern: 3,
      reason: "2 missed calls + 1 unconfirmed visit + no human confirmation in 48h.",
      alert: {
        to: "Priya · daughter",
        detail: "Schedule + visit status only",
        text: "Two morning calls missed (Mon, Tue). Dev promised a visit Tue 6pm but has not confirmed. Can you confirm or authorise a welfare check?"
      }
    },
    {
      day: 2, time: "08:35", title: "Daughter authorises help",
      feed: [
        { actor: "daughter", text: "I’m abroad until Sunday. Please ask Dr. Nair’s clinic to do a welfare call — I authorise it." },
        { actor: "loop", text: "Authorisation recorded. Contacting the clinic with the minimum needed: name, address, concern. No diagnosis." }
      ],
      concern: 3,
      reason: "Escalated to the authorised family contact. Clinic authorisation received."
    },
    {
      day: 2, time: "08:40", title: "Clinic asked — yes or no",
      feed: [{ actor: "loop", text: "Welfare check requested by Priya (authorised contact). No confirmed contact since Sunday. Can a nurse call or visit today? Yes or no." }],
      tasks: [{ id: "clinic", title: "Welfare check", owner: "Nurse · Dr. Nair’s clinic", due: "Wed 17:00", status: "awaiting", note: "Waiting for a yes or no." }],
      concern: 3,
      reason: "A second named owner is being asked. The first task stays open."
    },
    {
      day: 2, time: "08:45", title: "Nurse commits",
      feed: [{ actor: "nurse", text: "Yes. We’ll call at 11 and visit at 4 if he doesn’t pick up.", tone: "good" }],
      tasks: [{ id: "clinic", status: "promised", note: "Promised by the clinic. Follow-up scheduled for 17:00." }],
      concern: 3,
      reason: "The clinic has committed. Waiting for confirmation of the visit."
    },
    {
      day: 2, time: "16:05", title: "Visit confirmed",
      feed: [
        { actor: "nurse", text: "Visited Mr Rao. He’s okay — a little dehydrated. GP will call tomorrow. No emergency.", tone: "good" },
        { actor: "loop", text: "Visit confirmed by the clinic at 16:05. Closing the loop. Medical detail stays with the clinical team.", tone: "good" },
        { actor: "loop", text: "Priya notified: visit confirmed. Dev told only that the visit is no longer needed — no health details." },
        { actor: "system", text: "Closed 55h after the first missed call: one confirmed visit, zero medical advice given.", tone: "good" }
      ],
      tasks: [
        { id: "visit", status: "closed", note: "Never confirmed. Superseded by the clinic welfare visit." },
        { id: "clinic", status: "confirmed", note: "Confirmed by the clinic at Wed 16:05." }
      ],
      visitLine: "Clinic welfare visit confirmed Wed 16:05. The neighbour visit was never confirmed.",
      concern: 4,
      reason: "The clinic confirmed the visit. Loop closed.",
      resolved: true,
      alert: {
        to: "Priya · daughter",
        detail: "Visit confirmed",
        text: "A nurse visited at 16:05. Mr Rao is okay. The clinic will follow up. Loop closed.",
        resolved: true
      }
    }
  ];

  var CHAT_STEPS = [
    {
      day: 0, time: "09:00", title: "Daughter posts in the group",
      feed: [{ actor: "daughter", text: "Can someone check on Dad? I’m travelling and his morning call went unanswered." }],
      missed: 1, concern: 0, noOwner: true,
      reason: "A message, not a task."
    },
    {
      day: 0, time: "09:20", title: "Neighbour assumes",
      feed: [{ actor: "neighbour", text: "I’m sure he’s fine — but someone should pop by." }],
      missed: 2, concern: 0
    },
    {
      day: 0, time: "09:25", title: "“Someone else will do it”",
      feed: [
        { actor: "friend", text: "👍 Someone closer should go." },
        { actor: "system", text: "No task. No owner. No deadline.", tone: "warn" }
      ],
      concern: 1, noOwner: true
    },
    {
      day: 0, time: "09:30", title: "Everyone has seen it",
      feed: [{ actor: "system", text: "Seen by 5 people. Zero commitments. The group has spread the responsibility until it disappeared.", tone: "warn" }],
      concern: 1
    },
    {
      day: 1, time: "08:30", title: "Daughter asks again",
      feed: [
        { actor: "daughter", text: "Did anyone manage to visit?" },
        { actor: "system", text: "Seen by 5. No reply.", tone: "warn" }
      ],
      missed: 2, concern: 2
    },
    {
      day: 2, time: "09:00", title: "The false assumption",
      feed: [
        { actor: "daughter", text: "I’ll assume someone went. Thanks all." },
        { actor: "system", text: "Priya now believes a visit happened. Nobody has confirmed it.", tone: "alert" }
      ],
      falseBelief: true, concern: 3
    },
    {
      day: 2, time: "09:05", title: "And a privacy leak",
      feed: [
        { actor: "system", text: "The same thread contains Mr Rao’s health note. Five people can read it. There is no consent filter in a group chat.", tone: "alert" },
        { actor: "system", text: "“Mild hypertension, last BP 138/86.” — visible to everyone in the group.", tone: "alert" }
      ],
      overshare: true, concern: 3
    },
    {
      day: 2, time: "09:06", title: "Outcome",
      feed: [{ actor: "system", text: "Unresolved after 48 hours. No owner. No confirmation. A false belief that someone acted.", tone: "alert" }],
      summary: "Unresolved after 48 hours", concern: 3
    }
  ];

  return {
    DAYS: DAYS,
    PEOPLE: PEOPLE,
    FIELDS: FIELDS,
    DEFAULT_CONSENT: DEFAULT_CONSENT,
    ROLE_INFO: ROLE_INFO,
    ACTORS: ACTORS,
    FIELD_VALUES: FIELD_VALUES,
    STEPS: { loop: LOOP_STEPS, chat: CHAT_STEPS }
  };
})();
