/* ============================================================
   Loop: scenario data
   ============================================================ */
window.LOOP_DATA = (function () {
  "use strict";

  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  var PEOPLE = [
    { id: "daughter", name: "Priya", role: "Daughter", initials: "PR", purpose: "Care coordination", note: "Travelling this week" },
    { id: "neighbour", name: "Dev", role: "Neighbour", initials: "DV", purpose: "Practical help", note: "Agreed to visit" },
    { id: "doctor", name: "Dr. Nair", role: "GP", initials: "DN", purpose: "Clinical care", note: "Their GP" }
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
    rao: { name: "Older adult", sub: "Lives alone", initials: "OA", note: "You see everything. You choose what others see." },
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
    doctor: { name: "Dr. Nair · GP", initials: "DN" },
    friend: { name: "Ravi · family friend", initials: "RV" },
    rao: { name: "Older adult", initials: "OA" }
  };

  var FIELD_VALUES = {
    hours: "9–11am and 4–6pm. Please call before coming.",
    health: "Mild hypertension. Last BP 138/86 (Dr. Nair, 12 Nov).",
    meds: "Amlodipine 5 mg at 8am, prescribed by Dr. Nair.",
    location: "Home address and spare-key holder, set by the older adult."
  };

  // Demo week health routine, one entry per day (Mon..Sun).
  // Medicine and exercise slip on Tue to Thu while calls are missed,
  // then recover after the clinic visit on Friday.
  var HEALTH_WEEK = [
    { day: "Mon", medicine: "taken", exercise: "taken" },
    { day: "Tue", medicine: "taken", exercise: "missed" },
    { day: "Wed", medicine: "missed", exercise: "missed" },
    { day: "Thu", medicine: "missed", exercise: "missed" },
    { day: "Fri", medicine: "taken", exercise: "taken" },
    { day: "Sat", medicine: "taken", exercise: "taken" },
    { day: "Sun", medicine: "taken", exercise: "taken" }
  ];

  var LOOP_STEPS = [
    {
      day: 0, time: "08:15", title: "Morning call missed",
      feed: [{ actor: "system", text: "Morning call: no answer.", tone: "warn" }],
      missed: 1, concern: 0,
      reason: "One missed call. Watching, not worrying yet.",
      visitLine: "No visit scheduled.",
      tasks: [{ id: "call", title: "Morning call", owner: "Loop (scheduled call)", due: "Mon 08:15", status: "awaiting", note: "No answer yet. One missed call is a signal, not yet a task for a person." }]
    },
    {
      day: 0, time: "18:30", title: "Evening call also missed",
      feed: [{ actor: "system", text: "Evening call: no answer again today.", tone: "warn" }],
      missed: 1, concern: 1,
      reason: "Two calls missed in one day. Loop will try again tomorrow morning.",
      tasks: [{ id: "call", status: "unconfirmed", note: "No answer today. Loop retries tomorrow at 08:15." }]
    },
    {
      day: 1, time: "08:15", title: "Second morning call missed",
      feed: [
        { actor: "system", text: "Second morning call: no answer.", tone: "warn" },
        { actor: "loop", kind: "reason", text: "Two of two morning calls missed, and no human has confirmed they are okay since Sunday. Time to ask one specific person, not the group." }
      ],
      missed: 2, concern: 1,
      reason: "2 of 2 morning calls missed. No confirmed contact since Sunday.",
      tasks: [{ id: "call", status: "unconfirmed", note: "Two morning calls missed. A person needs to check." }]
    },
    {
      day: 1, time: "08:40", title: "A specific ask",
      feed: [{ actor: "loop", text: "Morning, Dev. Two calls have gone unanswered. Can you visit today before 6pm? Yes or no." }],
      tasks: [
        { id: "call", status: "unconfirmed" },
        { id: "visit", title: "Home visit", owner: "Dev · neighbour", due: "Tue 18:00", status: "awaiting", note: "Waiting for a yes or no. A “maybe” will not be recorded as a commitment." }
      ],
      visitLine: "Visit requested from neighbour, awaiting a yes or no.",
      concern: 1,
      reason: "One named person has been asked. Waiting for a clear answer."
    },
    {
      day: 1, time: "08:42", title: "“I’ll try” is not a yes",
      feed: [
        { actor: "neighbour", text: "I’ll try to drop by after lunch." },
        { actor: "loop", text: "Thanks. I need a clear yes or no so it doesn’t get lost. Will you visit before 6pm?" }
      ],
      concern: 1,
      reason: "A “maybe” is recorded as unanswered, not as a plan."
    },
    {
      day: 1, time: "08:43", title: "Commitment recorded",
      feed: [
        { actor: "neighbour", text: "Yes, before 6." },
        { actor: "loop", text: "Locked in: Dev, visit by 6pm. I’ll check back at 6:15.", tone: "good" }
      ],
      tasks: [{ id: "visit", status: "promised", note: "One owner, one deadline. Promised, not yet confirmed." }],
      visitLine: "Neighbour visit promised for Tue 6pm, not yet confirmed.",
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
        { actor: "loop", text: "Escalating to Priya, the authorised contact. Sharing schedule and visit status only; health notes withheld.", tone: "alert" }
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
      day: 3, time: "09:05", title: "Daughter authorises help",
      feed: [
        { actor: "daughter", text: "I’m abroad until Sunday. Please ask Dr. Nair’s clinic to do a welfare call. I authorise it." },
        { actor: "loop", text: "Authorisation recorded. Contacting the clinic with the minimum needed: name, address, concern. No diagnosis." }
      ],
      concern: 3,
      reason: "Escalated to the authorised family contact. Clinic authorisation received."
    },
    {
      day: 3, time: "11:20", title: "Clinic asked, yes or no",
      feed: [{ actor: "loop", text: "Welfare check requested by Priya (authorised contact). No confirmed contact since Sunday. Can a nurse call or visit today? Yes or no." }],
      tasks: [{ id: "clinic", title: "Welfare check", owner: "Nurse · Dr. Nair’s clinic", due: "Thu 17:00", status: "awaiting", note: "Waiting for a yes or no." }],
      concern: 3,
      reason: "A second named owner is being asked. The first task stays open."
    },
    {
      day: 3, time: "15:40", title: "Nurse commits",
      feed: [{ actor: "nurse", text: "Yes. We’ll call at 11 tomorrow and visit at 4 if he doesn’t pick up.", tone: "good" }],
      tasks: [{ id: "clinic", status: "promised", note: "Promised by the clinic. Visit scheduled Fri 16:00." }],
      concern: 3,
      reason: "The clinic has committed. Waiting for confirmation of the visit."
    },
    {
      day: 4, time: "16:05", title: "Visit confirmed",
      feed: [
        { actor: "nurse", text: "Visited them. They are okay, a little dehydrated. GP will call tomorrow. No emergency.", tone: "good" },
        { actor: "loop", text: "Visit confirmed by the clinic at 16:05. Closing the loop. Medical detail stays with the clinical team.", tone: "good" },
        { actor: "loop", text: "Priya notified: visit confirmed. Dev told only that the visit is no longer needed. No health details." },
        { actor: "system", text: "Closed four days after the first missed call: one confirmed visit, zero medical advice given.", tone: "good" }
      ],
      tasks: [
        { id: "visit", status: "closed", note: "Never confirmed. Superseded by the clinic welfare visit." },
        { id: "clinic", status: "confirmed", note: "Confirmed by the clinic at Fri 16:05." }
      ],
      visitLine: "Clinic welfare visit confirmed Fri 16:05. The neighbour visit was never confirmed.",
      concern: 4,
      reason: "The clinic confirmed the visit. Loop closed.",
      resolved: true,
      alert: {
        to: "Priya · daughter",
        detail: "Visit confirmed",
        text: "A nurse visited at 16:05. They are okay. The clinic will follow up. Loop closed.",
        resolved: true
      }
    },
    {
      day: 5, time: "10:00", title: "GP follow-up call",
      feed: [
        { actor: "nurse", text: "GP called them this morning. They are recovering well. We will check again on Monday.", tone: "good" },
        { actor: "loop", text: "Follow-up arranged. The loop stays closed unless a new call is missed.", tone: "good" }
      ],
      tasks: [{ id: "clinic", status: "confirmed", note: "GP follow-up done Sat. Next check Monday." }],
      concern: 4,
      resolved: true,
      reason: "The clinic confirmed the visit. Loop closed, follow-up arranged."
    },
    {
      day: 6, time: "09:30", title: "Week review",
      feed: [
        { actor: "loop", text: "Week review: two missed morning calls, one unconfirmed visit, one confirmed clinic visit. Medicine taken 5 of 7 days. Exercise done 4 of 7 days.", tone: "good" },
        { actor: "system", text: "They are okay. Loop remains closed.", tone: "good" }
      ],
      tasks: [{ id: "call", status: "closed", note: "Week closed. No task open." }],
      concern: 4,
      resolved: true,
      weekReview: true,
      reason: "The clinic confirmed the visit. Loop closed, follow-up arranged."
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
      feed: [{ actor: "neighbour", text: "I’m sure he’s fine, but someone should pop by." }],
      missed: 2, concern: 0
    },
    {
      day: 0, time: "09:25", title: "“Someone else will do it”",
      feed: [
        { actor: "friend", text: "Someone closer should go." },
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
        { actor: "system", text: "The same thread contains a health note. Five people can read it. There is no consent filter in a group chat.", tone: "alert" },
        { actor: "system", text: "“Mild hypertension, last BP 138/86.” Visible to everyone in the group.", tone: "alert" }
      ],
      overshare: true, concern: 3
    },
    {
      day: 6, time: "09:06", title: "Outcome",
      feed: [{ actor: "system", text: "Unresolved after six days. No owner. No confirmation. A false belief that someone acted.", tone: "alert" }],
      summary: "Unresolved after six days", concern: 3
    }
  ];

  // Phone pop-up alerts shown during playback, keyed by step title.
  // to = ACTORS key; text = the alert message on that person's phone.
  var STEP_NOTIFY = {
    "A specific ask": [
      { to: "neighbour", text: "Loop: Can you visit today before 6pm? Please reply yes or no." }
    ],
    "Commitment recorded": [
      { to: "daughter", text: "Loop: Dev confirmed a visit by 6pm. I will check at 6:15." }
    ],
    "Follow-up: did it happen?": [
      { to: "neighbour", text: "Loop: Did you visit? Reply yes, no, or reschedule." }
    ],
    "Connect the dots": [
      { to: "daughter", text: "Loop alert: two calls missed and yesterday’s visit is unconfirmed. Please confirm or authorise a welfare check." }
    ],
    "Clinic asked, yes or no": [
      { to: "doctor", text: "Loop: Welfare check requested by the authorised family contact. Please reply yes or no." }
    ],
    "Visit confirmed": [
      { to: "daughter", text: "Loop: Clinic visit confirmed at 16:05. They are okay." },
      { to: "neighbour", text: "Loop: The visit is covered now. Thank you." }
    ],
    "Week review": [
      { to: "daughter", text: "Loop: Week review complete. Clinic follow-up arranged for Monday." }
    ],
    "Daughter posts in the group": [
      { to: "neighbour", text: "Priya posted in the group: can someone check on them?" },
      { to: "friend", text: "Priya posted in the group: can someone check on them?" }
    ],
    "Outcome": [
      { to: "daughter", text: "Still unresolved after six days. No visit was ever confirmed." }
    ]
  };

  var TITLE_HINDI = {
    "Morning call missed": "सुबह की कॉल छूटी",
    "Evening call also missed": "शाम की कॉल भी छूटी",
    "Second morning call missed": "दूसरी सुबह की कॉल छूटी",
    "A specific ask": "एक निश्चित पूछ",
    "“I’ll try” is not a yes": "“कोशिश करूँगा” हाँ नहीं है",
    "Commitment recorded": "प्रतिबद्धता दर्ज",
    "Follow-up: did it happen?": "फॉलो-अप: क्या हुआ?",
    "Second follow-up": "दूसरा फॉलो-अप",
    "Connect the dots": "संकेत जोड़े गए",
    "Daughter authorises help": "बेटी ने सहायता की अनुमति दी",
    "Clinic asked, yes or no": "क्लिनिक से पूछा गया, हाँ या नहीं",
    "Nurse commits": "नर्स ने प्रतिबद्धता की",
    "Visit confirmed": "मुलाकात पुष्ट हुई",
    "GP follow-up call": "GP फॉलो-अप कॉल",
    "Week review": "सप्ताह समीक्षा",
    "Daughter posts in the group": "बेटी ने समूह में लिखा",
    "Neighbour assumes": "पड़ोसी मान लेता है",
    "“Someone else will do it”": "“कोई और करेगा”",
    "Everyone has seen it": "सबने देखा",
    "Daughter asks again": "बेटी फिर पूछती है",
    "The false assumption": "झूठी धारणा",
    "And a privacy leak": "और गोपनीयता रिसाव",
    "Outcome": "परिणाम"
  };

  var FEED_HINDI = {
    "Morning call: no answer.": "सुबह की कॉल: कोई जवाब नहीं।",
    "Evening call: no answer again today.": "शाम की कॉल: आज फिर कोई जवाब नहीं।",
    "Second morning call: no answer.": "दूसरी सुबह की कॉल: कोई जवाब नहीं।",
    "Two of two morning calls missed, and no human has confirmed they are okay since Sunday. Time to ask one specific person, not the group.": "दो सुबह की कॉल छूटीं, और रविवार के बाद से किसी ने पुष्टि नहीं की कि वे ठीक हैं। अब एक निश्चित व्यक्ति से पूछने का समय है, समूह से नहीं।",
    "Morning, Dev. Two calls have gone unanswered. Can you visit today before 6pm? Yes or no.": "नमस्ते Dev। दो कॉलों का जवाब नहीं मिला। क्या आप आज शाम 6 बजे से पहले जा सकते हैं? हाँ या नहीं।",
    "I’ll try to drop by after lunch.": "मैं दोपहर के बाद जाने की कोशिश करूँगा।",
    "Thanks. I need a clear yes or no so it doesn’t get lost. Will you visit before 6pm?": "धन्यवाद। मुझे स्पष्ट हाँ या नहीं चाहिए ताकि यह खो न जाए। क्या आप शाम 6 बजे से पहले जाएँगे?",
    "Yes, before 6.": "हाँ, शाम 6 बजे से पहले।",
    "Locked in: Dev, visit by 6pm. I’ll check back at 6:15.": "तय हो गया: Dev, शाम 6 बजे तक मुलाकात। मैं 6:15 पर फिर पूछूँगा।",
    "Dev, did you manage the visit? Yes / No / Reschedule.": "Dev, क्या मुलाकात हो पाई? हाँ, नहीं, या फिर से तय करें।",
    "No reply yet.": "अभी कोई जवाब नहीं।",
    "Checking again: did you visit yesterday? I need to close this loop.": "फिर से पूछ रहा हूँ: क्या आप कल गए थे? मुझे यह लूप बंद करना है।",
    "Still no confirmation. A promise is not proof.": "अभी भी पुष्टि नहीं। वादा सबूत नहीं होता।",
    "2 missed calls + 1 unconfirmed visit + daughter travelling + no confirmed contact since Sunday. This is a pattern, not a scheduling problem.": "2 कॉल छूटीं, 1 मुलाकात की पुष्टि नहीं हुई, बेटी यात्रा पर है, और रविवार के बाद कोई संपर्क पुष्ट नहीं। यह एक पैटर्न है, समय की समस्या नहीं।",
    "Escalating to Priya, the authorised contact. Sharing schedule and visit status only; health notes withheld.": "प्रिया को भेजा जा रहा है, जो अधिकृत संपर्क है। केवल कार्यक्रम और मुलाकात की स्थिति साझा की जाएगी; स्वास्थ्य नोट रोके जाएँगे।",
    "Two morning calls missed (Mon, Tue). Dev promised a visit Tue 6pm but has not confirmed. Can you confirm or authorise a welfare check?": "दो सुबह की कॉल छूटीं (सोम, मंगल)। Dev ने मंगल शाम 6 बजे जाने का वादा किया था लेकिन पुष्टि नहीं की। क्या आप पुष्टि कर सकते हैं या कल्याण जाँच की अनुमति दे सकते हैं?",
    "I’m abroad until Sunday. Please ask Dr. Nair’s clinic to do a welfare call. I authorise it.": "मैं रविवार तक विदेश हूँ। कृपया Dr. Nair के क्लिनिक से कल्याण कॉल करने को कहें। मैं अनुमति देती हूँ।",
    "Authorisation recorded. Contacting the clinic with the minimum needed: name, address, concern. No diagnosis.": "अनुमति दर्ज की गई। क्लिनिक से न्यूनतम जानकारी के साथ संपर्क किया जा रहा है: नाम, पता, चिंता। कोई निदान नहीं।",
    "Welfare check requested by Priya (authorised contact). No confirmed contact since Sunday. Can a nurse call or visit today? Yes or no.": "अधिकृत संपर्क प्रिया द्वारा कल्याण जाँच का अनुरोध किया गया। रविवार के बाद से कोई पुष्ट संपर्क नहीं। क्या नर्स आज कॉल या मुलाकात कर सकती है? हाँ या नहीं।",
    "Yes. We’ll call at 11 tomorrow and visit at 4 if he doesn’t pick up.": "हाँ। हम कल 11 बजे कॉल करेंगे और अगर जवाब न मिले तो 4 बजे मुलाकात करेंगे।",
    "Visited them. They are okay, a little dehydrated. GP will call tomorrow. No emergency.": "उनसे मुलाकात की। वे ठीक हैं, थोड़े निर्जलित हैं। GP कल कॉल करेगा। कोई आपात स्थिति नहीं।",
    "Visit confirmed by the clinic at 16:05. Closing the loop. Medical detail stays with the clinical team.": "क्लिनिक द्वारा 16:05 पर मुलाकात की पुष्टि हुई। लूप बंद किया जा रहा है। चिकित्सा विवरण क्लिनिकल टीम के पास ही रहेगा।",
    "Priya notified: visit confirmed. Dev told only that the visit is no longer needed. No health details.": "प्रिया को सूचित किया गया: मुलाकात पुष्ट हुई। Dev को केवल बताया गया कि अब मुलाकात की आवश्यकता नहीं है। कोई स्वास्थ्य विवरण नहीं।",
    "Closed four days after the first missed call: one confirmed visit, zero medical advice given.": "पहली छूटी कॉल के चार दिन बाद बंद: एक पुष्ट मुलाकात, कोई चिकित्सा सलाह नहीं दी गई।",
    "A nurse visited at 16:05. They are okay. The clinic will follow up. Loop closed.": "16:05 पर नर्स ने मुलाकात की। वे ठीक हैं। क्लिनिक आगे संपर्क करेगा। लूप बंद हो गया।",
    "GP called them this morning. They are recovering well. We will check again on Monday.": "GP ने आज सुबह उन्हें कॉल किया। वे अच्छी तरह ठीक हो रहे हैं। हम सोमवार को फिर जाँचेंगे।",
    "Follow-up arranged. The loop stays closed unless a new call is missed.": "आगे की जाँच तय कर दी गई है। जब तक नई कॉल न छूटे, लूप बंद रहेगा।",
    "Week review: two missed morning calls, one unconfirmed visit, one confirmed clinic visit. Medicine taken 5 of 7 days. Exercise done 4 of 7 days.": "सप्ताह समीक्षा: दो सुबह की कॉल छूटीं, एक मुलाकात की पुष्टि नहीं हुई, एक क्लिनिक मुलाकात पुष्ट हुई। दवा 7 में से 5 दिन ली गई। व्यायाम 7 में से 4 दिन हुआ।",
    "They are okay. Loop remains closed.": "वे ठीक हैं। लूप बंद रहेगा।",
    "Can someone check on Dad? I’m travelling and his morning call went unanswered.": "क्या कोई उन्हें देख सकता है? मैं यात्रा कर रही हूँ और उनकी सुबह की कॉल का जवाब नहीं मिला।",
    "I’m sure he’s fine, but someone should pop by.": "मुझे यकीन है वे ठीक हैं, लेकिन किसी को जाकर देखना चाहिए।",
    "Someone closer should go.": "किसी नज़दीक वाले को जाना चाहिए।",
    "No task. No owner. No deadline.": "कोई कार्य नहीं। कोई जिम्मेदार नहीं। कोई समय सीमा नहीं।",
    "Seen by 5 people. Zero commitments. The group has spread the responsibility until it disappeared.": "5 लोगों ने देखा। कोई प्रतिबद्धता नहीं। समूह ने जिम्मेदारी फैला दी जब तक वह गायब न हो गई।",
    "Did anyone manage to visit?": "क्या कोई मुलाकात कर पाया?",
    "Seen by 5. No reply.": "5 ने देखा। कोई जवाब नहीं।",
    "I’ll assume someone went. Thanks all.": "मैं मान लूँगी कि कोई गया होगा। धन्यवाद सभी को।",
    "Priya now believes a visit happened. Nobody has confirmed it.": "प्रिया अब मानती है कि मुलाकात हुई होगी। किसी ने पुष्टि नहीं की।",
    "The same thread contains a health note. Five people can read it. There is no consent filter in a group chat.": "उसी थ्रेड में एक स्वास्थ्य नोट है। पाँच लोग उसे पढ़ सकते हैं। ग्रुप चैट में कोई सहमति फ़िल्टर नहीं है।",
    "“Mild hypertension, last BP 138/86.” Visible to everyone in the group.": "“हल्का उच्च रक्तचाप, आखिरी BP 138/86।” सबके लिए दृश्यमान।",
    "Unresolved after six days. No owner. No confirmation. A false belief that someone acted.": "छह दिनों के बाद भी अनसुलझा। कोई जिम्मेदार नहीं। कोई पुष्टि नहीं। किसी के कार्य करने की झूठी धारणा।"
  };

  return {
    DAYS: DAYS,
    PEOPLE: PEOPLE,
    FIELDS: FIELDS,
    DEFAULT_CONSENT: DEFAULT_CONSENT,
    ROLE_INFO: ROLE_INFO,
    ACTORS: ACTORS,
    FIELD_VALUES: FIELD_VALUES,
    HEALTH_WEEK: HEALTH_WEEK,
    FEED_HINDI: FEED_HINDI,
    TITLE_HINDI: TITLE_HINDI,
    STEP_NOTIFY: STEP_NOTIFY,
    STEPS: { loop: LOOP_STEPS, chat: CHAT_STEPS }
  };
})();
