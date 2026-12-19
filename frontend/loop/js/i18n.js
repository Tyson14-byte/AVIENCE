/* ============================================================
   Loop: English / Hindi website translation.
   One language toggle (shared with voice narration, stored
   under loop-lang) switches all static page text and, via
   re-render + applyStatic(), all demo-generated text.
   Dynamic renderers call applyStatic() after rendering;
   the walker translates text nodes by exact-string map and
   remembers originals so switching back restores English.
   Narration captions/updates keep the language they were
   spoken in and are skipped.
   ============================================================ */
window.LoopI18n = (function () {
  "use strict";

  var STORAGE_KEY = "loop-lang";
  var lang = "en";
  try {
    lang = window.localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en";
  } catch (e) { /* default English */ }

  var listeners = [];
  var originals = new Map();

  var TEXT = {
    "Loop: care coordination for older adults": "Loop: वरिष्ठ नागरिकों के लिए देखभाल समन्वय",
    "Skip to content": "सामग्री पर जाएँ",
    "Problem": "समस्या",
    "How it works": "कैसे काम करता है",
    "Consult": "परामर्श",
    "Privacy & safety": "गोपनीयता और सुरक्षा",
    "Run the demo": "डेमो चलाएँ",
    "A care coordinator that turns “I’ll try” into a confirmed visit.": "एक देखभाल समन्वयक जो “कोशिश करूँगा” को पुष्ट मुलाकात में बदलता है।",
    "Loop helps a family and neighbours coordinate care for an older adult living alone. Each task gets one owner and one deadline, and it is marked done only when someone confirms it.": "Loop परिवार और पड़ोसियों को अकेले रहने वाले वरिष्ठ नागरिक की देखभाल में समन्वय करने में मदद करता है। हर कार्य को एक जिम्मेदार और एक समय सीमा मिलती है, और वह तभी पूरा माना जाता है जब कोई पुष्टि करे।",
    "Start consult": "परामर्श शुरू करें",
    "Consent-controlled · One owner per task · No medical advice": "सहमति-नियंत्रित · प्रति कार्य एक जिम्मेदार · कोई चिकित्सा सलाह नहीं",
    "The 8:15 call went unanswered again. Can you visit today before 6?": "8:15 वाली कॉल का फिर जवाब नहीं मिला। क्या आप आज शाम 6 बजे से पहले जा सकते हैं?",
    "Yes or no.": "हाँ या नहीं।",
    "Dev · neighbour": "Dev · पड़ोसी",
    "I’ll try to drop by.": "मैं रुककर जाने की कोशिश करूँगा।",
    "I need a yes or no so it doesn’t get lost.": "मुझे हाँ या नहीं चाहिए ताकि यह खो न जाए।",
    "Yes, before 6.": "हाँ, शाम 6 बजे से पहले।",
    "TASK 01": "कार्य 01",
    "Promised": "वादा किया",
    "Home visit": "घर का दौरा",
    "Owner · Dev": "जिम्मेदार · Dev",
    "Due · 18:00": "समय · 18:00",
    "Follow-up scheduled · 18:15": "फॉलो-अप निर्धारित · 18:15",
    "2 missed check-ins": "2 छूटी जाँच-कॉल",
    "Mon + Tue": "सोम + मंगल",
    "Visit confirmed": "मुलाकात पुष्ट हुई",
    "Clinic · Wed 16:05": "क्लिनिक · बुध 16:05",
    "Problem": "समस्या",
    "Shared care, unclear ownership. Nobody sees the whole picture.": "साझा देखभाल, अस्पष्ट जिम्मेदारी। कोई पूरी तस्वीर नहीं देखता।",
    "Approach": "तरीका",
    "One owner and one deadline per task. Confirmation before closure.": "प्रति कार्य एक जिम्मेदार और एक समय सीमा। बंद होने से पहले पुष्टि आवश्यक है।",
    "Real": "असली",
    "Website, voiced demo, consent matrix, health tracker, Olostep care lookup.": "वेबसाइट, आवाज़ वाला डेमो, सहमति मैट्रिक्स, स्वास्थ्य ट्रैकर, Olostep देखभाल खोज।",
    "Simulated": "अनुकरण",
    "People, calls and messages are scripted. No real health data.": "लोग, कॉल और संदेश पटकथा-आधारित हैं। कोई असली स्वास्थ्य डेटा नहीं।",
    "The problem": "समस्या",
    "Care is shared, but responsibility isn’t.": "देखभाल साझा है, लेकिन जिम्मेदारी नहीं।",
    "No one sees the pattern": "पैटर्न कोई नहीं देखता",
    "Priya sees one missed call. Dev sees another. Only together do they signal a problem.": "प्रिया एक छूटी कॉल देखती है। Dev दूसरी देखता है। केवल साथ मिलकर वे समस्या का संकेत देते हैं।",
    "Privacy isn’t all or nothing": "गोपनीयता सब या कुछ नहीं है",
    "A neighbour can help without seeing medical records. Dev can visit without seeing health notes, medicines, or where the spare key is kept.": "पड़ोसी चिकित्सा रिकॉर्ड देखे बिना मदद कर सकता है। Dev स्वास्थ्य नोट्स, दवाएँ, या चाबी कहाँ रखी है, यह देखे बिना मुलाकात कर सकता है।",
    "“Someone” means no one": "“कोई” का मतलब कोई नहीं",
    "When a group is asked to help, each person assumes another will.": "जब समूह से मदद माँगी जाती है, हर व्यक्ति मान लेता है कि कोई और करेगा।",
    "The result is a false belief that someone has already acted. By evening, Priya assumes Dev visited, but nobody confirmed it.": "परिणाम यह होता है कि किसी ने पहले ही कार्य किया होगा, ऐसी झूठी धारणा बनती है। शाम तक प्रिया मान लेती है कि Dev गया होगा, लेकिन किसी ने पुष्टि नहीं की।",
    "Swipe sideways to compare →": "तुलना के लिए बगल में स्वाइप करें →",
    "Group chat": "ग्रुप चैट",
    "Owner": "जिम्मेदार",
    "“Someone”": "“कोई”",
    "One named person": "एक नामित व्यक्ति",
    "Deadline": "समय सीमा",
    "None": "कोई नहीं",
    "Recorded time": "दर्ज समय",
    "Silence means": "मौन का अर्थ",
    "Assumed done": "किया गया मान लिया जाता है",
    "Unconfirmed, so follow up": "पुष्ट नहीं, इसलिए फॉलो-अप करें",
    "Who sees details": "विवरण कौन देखता है",
    "Everyone": "सभी",
    "Only what each person is allowed": "केवल वही जो प्रत्येक व्यक्ति को अनुमति है",
    "Record": "रिकॉर्ड",
    "Scrolling messages": "स्क्रॉल होते संदेश",
    "Auditable log": "ऑडिट लॉग",
    "From a missed call to a confirmed visit.": "एक छूटी कॉल से पुष्ट मुलाकात तक।",
    "Notice": "नोटिस करें",
    "Loop compares missed calls, replies and visit status across days and people.": "Loop दिनों और लोगों के बीच छूटी कॉल, जवाब और मुलाकात स्थिति की तुलना करता है।",
    "Ask": "पूछें",
    "It asks one named person, with a deadline: “Can you visit before 6? Yes or no.”": "यह एक नामित व्यक्ति से समय सीमा के साथ पूछता है: “क्या आप शाम 6 बजे से पहले जा सकते हैं? हाँ या नहीं।”",
    "Confirm": "पुष्टि करें",
    "A “yes” is recorded with a deadline. A “maybe” stays unanswered.": "“हाँ” समय सीमा के साथ दर्ज किया जाता है। “शायद” अनुत्तरित रहता है।",
    "Follow up": "फॉलो-अप करें",
    "At the deadline, Loop checks. No reply means unconfirmed, and it escalates.": "समय सीमा पर Loop जाँच करता है। कोई जवाब न हो तो वह अपुष्ट माना जाता है और बढ़ा दिया जाता है।",
    "Messages are drafted by the system. A task ledger records what is true. A person confirms anything important.": "संदेश प्रणाली द्वारा तैयार किए जाते हैं। कार्य खाता दर्ज करता है कि क्या सच है। कोई व्यक्ति महत्वपूर्ण बात की पुष्टि करता है।",
    "One week with Loop": "Loop के साथ एक सप्ताह",
    "Compare what happens in a group chat and in Loop. All people and events are fictional.": "तुलना करें कि ग्रुप चैट में और Loop में क्या होता है। सभी लोग और घटनाएँ काल्पनिक हैं।",
    "With Loop": "Loop के साथ",
    "Play": "चलाएँ",
    "Pause": "रोकें",
    "Spoken updates": "बोले गए अपडेट",
    "what Loop says, as it says it": "Loop जो कहता है, जैसे-जैसे कहता है",
    "No updates yet. Press Play and listen.": "अभी कोई अपडेट नहीं। सुनने के लिए Play दबाएँ।",
    "Activity": "गतिविधि",
    "simulated": "अनुकरणित",
    "What each person sees": "प्रत्येक व्यक्ति क्या देखता है",
    "consent-filtered": "सहमति-फ़िल्टर किया गया",
    "no filter": "कोई फ़िल्टर नहीं",
    "Older adult": "वरिष्ठ नागरिक",
    "Health tracker": "स्वास्थ्य ट्रैकर",
    "today · medicine and exercise": "आज · दवा और व्यायाम",
    "The older adult confirms each medicine and exercise themselves. Loop follows up if one is missed. These details follow their consent settings: only people they allow can see them.": "वरिष्ठ नागरिक स्वयं प्रत्येक दवा और व्यायाम की पुष्टि करते हैं। यदि कोई छूटता है तो Loop फॉलो-अप करता है। ये विवरण उनकी सहमति सेटिंग का पालन करते हैं: केवल वे लोग देख सकते हैं जिन्हें वे अनुमति दें।",
    "Medicine": "दवा",
    "Exercise": "व्यायाम",
    "Loading today’s tracker…": "आज का ट्रैकर लोड हो रहा है…",
    "Demo week, Mon to Sun": "डेमो सप्ताह, सोम से रविवार",
    "Medicine and exercise by day in the demo story. The highlighted day follows playback.": "डेमो कहानी में दिन के अनुसार दवा और व्यायाम। हाइलाइट किया दिन प्लेबैक का पालन करता है।",
    "Find care nearby": "पास में देखभाल खोजें",
    "Olostep-verified nearby": "Olostep द्वारा सत्यापित, पास में",
    "If they do not respond, Loop looks up a nearby": "यदि वे जवाब नहीं देते, तो Loop पास में खोजता है",
    "pharmacy": "फार्मेसी",
    "(medicine),": "(दवा),",
    "doctor / clinic": "डॉक्टर / क्लिनिक",
    ", or": ", या",
    "hospital": "अस्पताल",
    "and shares it with the neighbour, daughter and coordinator. Public details only, never their health notes. In a real emergency call": "और पड़ोसी, बेटी और समन्वयक के साथ साझा करता है। केवल सार्वजनिक विवरण, कभी उनके स्वास्थ्य नोट्स नहीं। वास्तविक आपात स्थिति में कॉल करें",
    "or": "या",
    "now.": "अभी।",
    "Medicine · pharmacy": "दवा · फार्मेसी",
    "Doctor · clinic": "डॉक्टर · क्लिनिक",
    "Emergency · hospital": "आपातकाल · अस्पताल",
    "Nothing searched yet. This panel spends no Olostep credits until a button is pressed.": "अभी तक कुछ खोजा नहीं गया। बटन दबाने तक यह पैनल Olostep क्रेडिट खर्च नहीं करता।",
    "Fictional people and events. Consent changes in the next section apply live to these role views.": "सभी लोग और घटनाएँ काल्पनिक हैं। अगले अनुभाग में सहमति परिवर्तन इन भूमिका दृश्यों पर सीधे लागू होते हैं।",
    "Privacy and safety": "गोपनीयता और सुरक्षा",
    "The older adult decides who sees what.": "वरिष्ठ नागरिक तय करते हैं कि कौन क्या देखे।",
    "He chooses, for each person and each purpose, what they can see. He can change this at any time, and every change is logged. Dev sees visiting hours and his task. He does not see health notes, medicines or where the spare key is kept.": "वे प्रत्येक व्यक्ति और प्रत्येक उद्देश्य के लिए चुनते हैं कि वह क्या देख सकता है। वे कभी भी बदल सकते हैं, और हर परिवर्तन दर्ज किया जाता है। Dev को मुलाकात के घंटे और उसका कार्य दिखता है। उसे स्वास्थ्य नोट्स, दवाएँ, या चाबी कहाँ रखी है, यह नहीं दिखता।",
    "Editing as the older adult": "वरिष्ठ नागरिक के रूप में संपादन",
    "Only they can change these. Every change applies live to the demo above.": "केवल वे ही इन्हें बदल सकते हैं। हर परिवर्तन ऊपर के डेमो पर सीधे लागू होता है।",
    "of 18 permissions granted": "/ 18 अनुमतियाँ दी गईं",
    "Swipe sideways to see all three people →": "तीनों लोगों को देखने के लिए बगल में स्वाइप करें →",
    "Data sharing permissions controlled by the older adult": "वरिष्ठ नागरिक द्वारा नियंत्रित डेटा साझा अनुमतियाँ",
    "No changes yet. Every change here is logged and reversible.": "अभी कोई परिवर्तन नहीं। यहाँ हर परिवर्तन दर्ज और उलटा जा सकता है।",
    "How concerns are escalated": "चिंताएँ कैसे बढ़ाई जाती हैं",
    "If there is an immediate danger, a person confirms before emergency services are called.": "यदि तत्काल खतरा है, तो आपातकालीन सेवाओं को बुलाने से पहले कोई व्यक्ति पुष्टि करता है।",
    "Remind": "याद दिलाएँ",
    "Remind the person who made the promise.": "वादा करने वाले व्यक्ति को याद दिलाएँ।",
    "Ask a backup": "विकल्प से पूछें",
    "Ask one backup person.": "एक विकल्प व्यक्ति से पूछें।",
    "Inform family": "परिवार को सूचित करें",
    "Inform authorised family, with only schedule and task status.": "केवल कार्यक्रम और कार्य स्थिति के साथ अधिकृत परिवार को सूचित करें।",
    "Route to clinic": "क्लिनिक को भेजें",
    "Route health concerns to the clinic. Clinicians decide next steps.": "स्वास्थ्य चिंताओं को क्लिनिक को भेजें। क्लिनिक के विशेषज्ञ अगले कदम तय करते हैं।",
    "What Loop will not do": "Loop क्या नहीं करेगा",
    "Loop will not diagnose, advise on medication, or decide that someone is fine. A “maybe” is recorded as unanswered, alerts are filtered by consent, and every question, answer and permission change is written to an audit log that the older adult can see. The older adult, their family or their clinician can pause the agent, reassign a task or revoke access.": "Loop निदान नहीं करेगा, दवा पर सलाह नहीं देगा, या यह तय नहीं करेगा कि कोई ठीक है। “शायद” अनुत्तरित दर्ज किया जाता है, अलर्ट सहमति से फ़िल्टर किए जाते हैं, और हर प्रश्न, उत्तर और अनुमति परिवर्तन ऑडिट लॉग में लिखा जाता है जिसे वरिष्ठ नागरिक देख सकते हैं। वरिष्ठ नागरिक, उनका परिवार या उनका चिकित्सक एजेंट को रोक सकते हैं, कार्य बदल सकते हैं, या पहुँच वापस ले सकते हैं।",
    "Loop is a prototype. All people and events are fictional and no real health data is used.": "Loop एक प्रोटोटाइप है। सभी लोग और घटनाएँ काल्पनिक हैं और कोई असली स्वास्थ्य डेटा उपयोग नहीं किया जाता।",
    "Built with Python (FastAPI), SQLite and the Olostep API. Consent checks run on the server on every request.": "Python (FastAPI), SQLite और Olostep API से बनाया गया। सहमति जाँच हर अनुरोध पर सर्वर पर चलती है।",
    /* dynamic demo strings */
    "Morning calls": "सुबह की कॉलें",
    "Last confirmed contact": "आखिरी पुष्ट संपर्क",
    "Previous Sun 18:40": "पिछला रविवार 18:40",
    "Fri 16:05 · clinic": "शुक्र 16:05 · क्लिनिक",
    "Confirmed visits": "पुष्ट मुलाकातें",
    "Open tasks": "खुले कार्य",
    "Medicine today": "आज दवा",
    "Exercise today": "आज व्यायाम",
    "Done": "हो गया",
    "Missed": "छूटा",
    "Not tracked": "ट्रैक नहीं",
    "Assumed visit": "मानी गई मुलाकात",
    "Yes": "हाँ",
    "2 missed calls + 0 confirmations = nobody actually knows.": "2 छूटी कॉल + 0 पुष्टियाँ = कोई सच में नहीं जानता।",
    "A clinic visit was confirmed. The loop is closed.": "क्लिनिक मुलाकात पुष्ट हुई। लूप बंद हो गया।",
    "Missed calls + an unconfirmed task = a pattern worth acting on.": "छूटी कॉल + अपुष्ट कार्य = कार्रवाई योग्य पैटर्न।",
    "One missed call is not yet a pattern. Watching.": "एक छूटी कॉल अभी पैटर्न नहीं है। निगरानी जारी है।",
    "Calm": "शांत",
    "Watch": "निगरानी",
    "Concern": "चिंता",
    "Escalated": "बढ़ाया गया",
    "Resolved": "हल हो गया",
    "Why now": "कारण",
    "Outcome": "परिणाम",
    "Accountability": "जवाबदेही",
    "False comfort": "झूठी राहत",
    "No owner": "कोई जिम्मेदार नहीं",
    "Open": "खुला",
    "Confirmation": "पुष्टि",
    "Messages in thread": "थ्रेड में संदेश",
    "People who replied": "जवाब देने वाले लोग",
    "Visits confirmed": "पुष्ट मुलाकातें",
    "A message is not a task. Nobody owns the outcome.": "संदेश कार्य नहीं होता। कोई परिणाम का जिम्मेदार नहीं है।",
    "Priya believes someone visited. Nobody has confirmed it.": "प्रिया मानती है कि किसी ने मुलाकात की होगी। किसी ने पुष्टि नहीं की है।",
    " Health details are visible to all five members.": " स्वास्थ्य विवरण सभी पाँच सदस्यों को दिखता है।",
    "Loop closed": "लूप बंद हो गया",
    "Escalated to Priya · daughter": "प्रिया · बेटी को बढ़ाया गया",
    "Escalated to ": "बढ़ाया गया: ",
    "Schedule + visit status only": "केवल कार्यक्रम + मुलाकात स्थिति",
    "Visit confirmed": "मुलाकात पुष्ट हुई",
    "TASK": "कार्य",
    "Awaiting": "प्रतीक्षा",
    "Unconfirmed": "पुष्टि नहीं",
    "Overdue": "अतिदेय",
    "Closed": "बंद",
    "GROUP REQUEST": "समूह अनुरोध",
    "Check on them": "उन्हें देखें",
    "Owner · No one (5 people saw it)": "जिम्मेदार · कोई नहीं (5 लोगों ने देखा)",
    "Due · No deadline": "समय · कोई समय सीमा नहीं",
    "Priya asked the group on Monday. Everyone assumed someone else would go. Nothing was ever confirmed.": "प्रिया ने सोमवार को समूह से पूछा। सभी ने माना कि कोई और जाएगा। किसी चीज़ की पुष्टि कभी नहीं हुई।",
    "No task yet.": "अभी कोई कार्य नहीं।",
    "A missed call alone is a signal, not a task.": "एक छूटी कॉल संकेत है, कार्य नहीं।",
    "Loop (scheduled call)": "Loop (निर्धारित कॉल)",
    "Nurse · Dr. Nair’s clinic": "नर्स · Dr. Nair का क्लिनिक",
    "Morning call": "सुबह की कॉल",
    "Welfare check": "कल्याण जाँच",
    "No answer yet. One missed call is a signal, not yet a task for a person.": "अभी कोई जवाब नहीं। एक छूटी कॉल संकेत है, अभी किसी व्यक्ति के लिए कार्य नहीं।",
    "No answer today. Loop retries tomorrow at 08:15.": "आज कोई जवाब नहीं। Loop कल 08:15 पर फिर प्रयास करेगा।",
    "Two morning calls missed. A person needs to check.": "दो सुबह की कॉल छूटीं। किसी व्यक्ति को जाँच करनी है।",
    "Waiting for a yes or no. A “maybe” will not be recorded as a commitment.": "हाँ या नहीं की प्रतीक्षा है। “शायद” को प्रतिबद्धता नहीं माना जाएगा।",
    "One owner, one deadline. Promised, not yet confirmed.": "एक जिम्मेदार, एक समय सीमा। वादा किया गया, पुष्टि अभी बाकी है।",
    "Due at 18:00. No confirmation from the owner.": "समय 18:00 था। जिम्मेदार से कोई पुष्टि नहीं।",
    "Overdue. Unconfirmed 14 hours after the deadline.": "अतिदेय। समय सीमा के 14 घंटे बाद भी पुष्टि नहीं।",
    "Waiting for a yes or no.": "हाँ या नहीं की प्रतीक्षा है।",
    "Promised by the clinic. Visit scheduled Fri 16:00.": "क्लिनिक ने वादा किया। मुलाकात शुक्र 16:00 निर्धारित है।",
    "Never confirmed. Superseded by the clinic welfare visit.": "कभी पुष्ट नहीं हुई। क्लिनिक कल्याण मुलाकात ने इसकी जगह ली।",
    "Confirmed by the clinic at Fri 16:05.": "शुक्र 16:05 पर क्लिनिक द्वारा पुष्ट।",
    "GP follow-up done Sat. Next check Monday.": "शनिवार को GP फॉलो-अप पूरा। अगली जाँच सोमवार।",
    "Week closed. No task open.": "सप्ताह बंद। कोई कार्य खुला नहीं।",
    "No visit scheduled.": "कोई मुलाकात निर्धारित नहीं।",
    "Visit requested from neighbour, awaiting a yes or no.": "पड़ोसी से मुलाकात का अनुरोध किया गया, हाँ या नहीं की प्रतीक्षा है।",
    "Neighbour visit promised for Tue 6pm, not yet confirmed.": "पड़ोसी मुलाकात मंगल शाम 6 बजे के लिए वादा की गई, पुष्टि अभी बाकी है।",
    "Clinic welfare visit confirmed Fri 16:05. The neighbour visit was never confirmed.": "क्लिनिक कल्याण मुलाकात शुक्र 16:05 पर पुष्ट हुई। पड़ोसी मुलाकात कभी पुष्ट नहीं हुई।",
    "One missed call. Watching, not worrying yet.": "एक छूटी कॉल। निगरानी जारी है, अभी चिंता नहीं।",
    "Two calls missed in one day. Loop will try again tomorrow morning.": "एक दिन में दो कॉल छूटीं। Loop कल सुबह फिर प्रयास करेगा।",
    "2 of 2 morning calls missed. No confirmed contact since Sunday.": "2 की 2 सुबह की कॉल छूटीं। रविवार के बाद से कोई पुष्ट संपर्क नहीं।",
    "One named person has been asked. Waiting for a clear answer.": "एक नामित व्यक्ति से पूछा गया है। स्पष्ट जवाब की प्रतीक्षा है।",
    "A “maybe” is recorded as unanswered, not as a plan.": "“शायद” को योजना नहीं, अनुत्तरित दर्ज किया जाता है।",
    "A promise now has a name and a deadline. Still no proof.": "वादा अब नाम और समय सीमा के साथ है। सबूत अभी भी नहीं है।",
    "The deadline has passed and the visit is unconfirmed.": "समय सीमा बीत गई और मुलाकात अपुष्ट है।",
    "Still unconfirmed. The promise is now overdue.": "अभी भी अपुष्ट। वादा अब अतिदेय है।",
    "2 missed calls + 1 unconfirmed visit + no human confirmation in 48h.": "2 छूटी कॉल + 1 अपुष्ट मुलाकात + 48 घंटों में कोई मानवीय पुष्टि नहीं।",
    "Escalated to the authorised family contact. Clinic authorisation received.": "अधिकृत पारिवारिक संपर्क को बढ़ाया गया। क्लिनिक अनुमति मिल गई है।",
    "A second named owner is being asked. The first task stays open.": "दूसरे नामित जिम्मेदार से पूछा जा रहा है। पहला कार्य खुला रहता है।",
    "The clinic has committed. Waiting for confirmation of the visit.": "क्लिनिक ने प्रतिबद्धता की है। मुलाकात की पुष्टि की प्रतीक्षा है।",
    "The clinic confirmed the visit. Loop closed.": "क्लिनिक ने मुलाकात की पुष्टि की। लूप बंद हो गया।",
    "The clinic confirmed the visit. Loop closed, follow-up arranged.": "क्लिनिक ने मुलाकात की पुष्टि की। लूप बंद हो गया, फॉलो-अप तय कर दिया गया है।",
    "shared": "साझा",
    "hidden": "छिपा",
    "Hidden by the older adult": "वरिष्ठ नागरिक द्वारा छिपा",
    "Filtered by the older adult’s consent": "वरिष्ठ नागरिक की सहमति से फ़िल्टर किया गया",
    "Full record · visible to you": "पूरा रिकॉर्ड · आपको दिख रहा है",
    "You decide who else sees this. ": "आप तय करें कि और कौन देखे। ",
    "The older adult controls this view. ": "वरिष्ठ नागरिक इस दृश्य को नियंत्रित करते हैं। ",
    "Change permissions": "अनुमतियाँ बदलें",
    "Group chat · 5 members · no consent filter": "ग्रुप चैट · 5 सदस्य · कोई सहमति फ़िल्टर नहीं",
    "Everyone in the group": "समूह में सभी",
    "Same thread, same details": "एक ही थ्रेड, एक ही विवरण",
    "Switching roles changes nothing here. In a group chat, everyone sees the thread, including health details.": "यहाँ भूमिकाएँ बदलने से कुछ नहीं बदलता। ग्रुप चैट में हर कोई थ्रेड देखता है, स्वास्थ्य विवरण सहित।",
    "overshared": "अधिक साझा",
    "Check-in status": "चेक-इन स्थिति",
    "Visit tasks": "मुलाकात कार्य",
    "Visiting hours": "मुलाकात के घंटे",
    "Health notes": "स्वास्थ्य नोट्स",
    "Medicines": "दवाएँ",
    "Home & key": "घर और चाबी",
    "Missed calls and last confirmed contact": "छूटी कॉल और आखिरी पुष्ट संपर्क",
    "Who promised what, and whether it happened": "किसने क्या वादा किया, और क्या हुआ",
    "When it is okay to drop by": "कब आना ठीक है",
    "Conditions and recent observations": "स्थितियाँ और हाल के अवलोकन",
    "Prescriptions and times": "प्रिस्क्रिप्शन और समय",
    "Address and spare-key holder": "पता और चाबी रखने वाला",
    "No missed check-ins.": "कोई छूटी जाँच-कॉल नहीं।",
    "9–11am and 4–6pm. Please call before coming.": "सुबह 9–11 और शाम 4–6। कृपया आने से पहले कॉल करें।",
    "Mild hypertension. Last BP 138/86 (Dr. Nair, 12 Nov).": "हल्का उच्च रक्तचाप। आखिरी BP 138/86 (Dr. Nair, 12 नवंबर)।",
    "Amlodipine 5 mg at 8am, prescribed by Dr. Nair.": "सुबह 8 बजे Amlodipine 5 mg, Dr. Nair द्वारा निर्धारित।",
    "Home address and spare-key holder, set by the older adult.": "घर का पता और चाबी रखने वाला, वरिष्ठ नागरिक द्वारा निर्धारित।",
    "Lives alone": "अकेले रहते हैं",
    "Daughter · travelling": "बेटी · यात्रा पर",
    "Neighbour · practical help": "पड़ोसी · व्यावहारिक सहायता",
    "GP · clinical care": "GP · नैदानिक देखभाल",
    "Care coordination": "देखभाल समन्वय",
    "Practical help": "व्यावहारिक सहायता",
    "Clinical care": "नैदानिक देखभाल",
    "Shared data": "साझा डेटा",
    "Connected": "जुड़ा हुआ",
    "All 5 people are in the group chat and see the same thread.": "सभी 5 लोग ग्रुप चैट में हैं और एक ही थ्रेड देखते हैं।",
    "Everyone is connected. Each person sees only what the older adult allows. Click a person to see their view.": "सभी जुड़े हुए हैं। प्रत्येक व्यक्ति केवल वही देखता है जिसकी वरिष्ठ नागरिक अनुमति देते हैं। किसी व्यक्ति का दृश्य देखने के लिए उस पर क्लिक करें।",
    "+1 family member": "+1 परिवार सदस्य",
    "Home": "मुख्य पृष्ठ",
    "Live demo": "लाइव डेमो",
    "Loop reasoning": "Loop का तर्क",
    "Demo snapshot": "डेमो स्नैपशॉट",
    "Verified via Olostep": "Olostep से सत्यापित",
    "Not yet verified": "अभी सत्यापित नहीं",
    "Phone pending verification": "फोन सत्यापन लंबित",
    "Still missing:": "अभी भी कमी:",
    ". Call to confirm before you go.": "। जाने से पहले कॉल कर पुष्टि करें।",
    "Source": "स्रोत",
    "phone": "फोन",
    "hours": "घंटे",
    "Signals": "संकेत",
    "Concern level": "चिंता स्तर",
    "Tasks": "कार्य",
    "Mon": "सोम",
    "Tue": "मंगल",
    "Wed": "बुध",
    "Thu": "गुरु",
    "Fri": "शुक्र",
    "Sat": "शनि",
    "Sun": "रवि",
    "Load more": "और लोड करें",
    "No missed check-ins.": "कोई छूटी जाँच-कॉल नहीं।",
    "Confirmed with Loop.": "Loop के साथ पुष्ट किया गया।",
    "Confirmed. Loop shows the routine as up to date.": "पुष्ट किया गया। Loop दिनचर्या को अद्यतन दिखा रहा है।",
    "Confirmed on this page (demo data).": "इस पृष्ठ पर पुष्ट किया गया (डेमो डेटा)।",
    "Today's routine, live from Loop. The older adult confirms each item themselves.": "आज की दिनचर्या, Loop से लाइव। वरिष्ठ नागरिक स्वयं प्रत्येक आइटम की पुष्टि करते हैं।",
    "Demo tracker shown on this page. Connect the backend to sync confirmations.": "इस पृष्ठ पर डेमो ट्रैकर दिखाया जा रहा है। सिंक के लिए बैकएंड कनेक्ट करें।",
    "Current care": "वर्तमान देखभाल",
    "medicines · prescription · doctor · hospital": "दवाएँ · प्रिस्क्रिप्शन · डॉक्टर · अस्पताल",
    "Current medicines": "वर्तमान दवाएँ",
    "Prescription": "प्रिस्क्रिप्शन",
    "Current doctor": "वर्तमान डॉक्टर",
    "Hospital": "अस्पताल",
    "Loading care details…": "देखभाल विवरण लोड हो रहा है…",
    "Open larger map": "बड़ा मैप खोलें",
    "Map showing the hospital near Kothrud, Pune": "Kothrud, Pune के पास अस्पताल दिखाता मैप",
    "Demo care details. In the real app these follow the older adult's consent settings: only authorised people see medicines and prescription.": "डेमो देखभाल विवरण। असली ऐप में ये वरिष्ठ नागरिक की सहमति सेटिंग का पालन करते हैं: केवल अधिकृत लोग दवाएँ और प्रिस्क्रिप्शन देखते हैं।",
    "08:00 · with breakfast": "08:00 · नाश्ते के साथ",
    "13:00 · after lunch": "13:00 · दोपहर भोजन के बाद",
    "Lunch medicine": "दोपहर की दवा",
    "Prescribed by Dr. Nair, GP · Last prescription 12 Nov 2026": "Dr. Nair, GP द्वारा निर्धारित · आखिरी प्रिस्क्रिप्शन 12 नवंबर 2026",
    "Showing demo care details on this page.": "इस पृष्ठ पर डेमो देखभाल विवरण दिखाए जा रहे हैं।",
    "No doctor listing yet.": "अभी डॉक्टर सूची नहीं है।",
    "No hospital listing yet.": "अभी अस्पताल सूची नहीं है।",
    "Stories": "कहानियाँ",
    "End": "अंत",
    "What families say": "परिवार क्या कहते हैं",
    "Short stories from the demo week. People and events are fictional.": "डेमो सप्ताह की छोटी कहानियाँ। लोग और घटनाएँ काल्पनिक हैं।",
    "Missed calls": "छूटी कॉलें",
    "Medicine routine": "दवा दिनचर्या",
    "Family alerts": "पारिवारिक अलर्ट",
    "“Loop called at 8:15. When there was no answer, it asked me, not the whole group. I was there the same morning.”": "“Loop ने 8:15 पर कॉल किया। जब जवाब नहीं मिला, उसने समूह से नहीं, मुझसे पूछा। मैं उसी सुबह वहाँ था।”",
    "“My medicines and my walk are ticked off here each day. My daughter sees the routine, but not my health notes.”": "“मेरी दवाएँ और सैर यहाँ हर दिन टिक हो जाती हैं। मेरी बेटी दिनचर्या देख सकती है, लेकिन मेरे स्वास्थ्य नोट्स नहीं।”",
    "“When they do not pick up, I get one clear alert with the clinic number. I do not have to guess who is going.”": "“जब वे फोन नहीं उठाते, मुझे क्लिनिक नंबर के साथ एक स्पष्ट अलर्ट मिलता है। मुझे अंदाज़ा नहीं लगाना पड़ता कि कौन जाएगा।”",
    "Neighbour": "पड़ोसी",
    "Daughter": "बेटी",
    "Example stories from the demo. People and events are fictional.": "डेमो की उदाहरण कहानियाँ। लोग और घटनाएँ काल्पनिक हैं।",
    "Loop does not provide medical advice. Do not use Loop information to replace clinical assessment, or delay, stop or modify medical care. If you think there is a medical emergency, call 112 or 108 immediately.": "Loop चिकित्सा सलाह नहीं देता। Loop की जानकारी को नैदानिक आकलन के विकल्प के रूप में उपयोग न करें, और चिकित्सा देखभाल में देरी, रोक या बदलाव न करें। यदि आपको लगे कि चिकित्सा आपात स्थिति है, तो तुरंत 112 या 108 कॉल करें।",
    "Care updates and tips from Loop": "Loop से देखभाल अपडेट और सुझाव",
    "Email address": "ईमेल पता",
    "Subscribe to updates": "अपडेट की सदस्यता लें",
    "We care about protecting your data. Read more in our": "हम आपके डेटा की सुरक्षा की परवाह करते हैं। और पढ़ें:",
    "section.": "अनुभाग में।",
    "Support": "सहायता",
    "People": "लोग",
    "Clinic": "क्लिनिक",
    "Please enter a valid email address.": "कृपया सही ईमेल पता डालें।",
    "Subscribing…": "सदस्यता ली जा रही है…",
    "Thank you. You are on the list.": "धन्यवाद। आप सूची में हैं।",
    "Demo page: connect the backend to subscribe for real.": "डेमो पेज: असली सदस्यता के लिए बैकएंड कनेक्ट करें।",
    "Care": "देखभाल",
    "Current care, medicines and nearby help.": "वर्तमान देखभाल, दवाएँ और आस-पास की सहायता।",
    "Medicines, prescription, doctor and hospital details, the hospital on a map, and a search for nearby care.": "दवाएँ, प्रिस्क्रिप्शन, डॉक्टर और अस्पताल का विवरण, मैप पर अस्पताल, और आस-पास की देखभाल की खोज।"
  };

  // Generated variants (step counts, tracked counts, day-dot titles).
  for (var n = 1; n <= 15; n++) {
    TEXT["Step " + n + " of 15"] = "चरण " + n + " / 15";
    TEXT["Step " + n + " of 12"] = "चरण " + n + " / 12";
  }
  for (var m = 1; m <= 8; m++) {
    TEXT["Step " + m + " of 8"] = "चरण " + m + " / 8";
  }
  for (var k = 0; k <= 5; k++) {
    TEXT[k + " tracked"] = k + " कार्य ट्रैक किए गए";
  }
  var DAY_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var DAY_HI = ["सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "रवि"];
  var NOTE_EN = ["missed", "today", "upcoming", "answered", "unknown"];
  var NOTE_HI = ["छूटी", "आज", "आगामी", "जवाब मिला", "अज्ञात"];
  DAY_EN.forEach(function (d, i) {
    NOTE_EN.forEach(function (note, j) {
      TEXT[d + " · " + note] = DAY_HI[i] + " · " + NOTE_HI[j];
    });
  });
  // Check-in sentence variants used in the role view.
  TEXT["1 morning call missed this week. Last confirmed contact: previous Sunday 18:40."] = "इस सप्ताह 1 सुबह की कॉल छूटी। आखिरी पुष्ट संपर्क: पिछला रविवार 18:40।";
  TEXT["2 morning calls missed this week. Last confirmed contact: previous Sunday 18:40."] = "इस सप्ताह 2 सुबह की कॉल छूटीं। आखिरी पुष्ट संपर्क: पिछला रविवार 18:40।";
  TEXT["0 morning calls missed this week. Last confirmed contact: previous Sunday 18:40."] = "इस सप्ताह 0 सुबह की कॉल छूटीं। आखिरी पुष्ट संपर्क: पिछला रविवार 18:40।";
  TEXT["No missed check-ins. Last confirmed contact: previous Sunday 18:40."] = "कोई छूटी जाँच-कॉल नहीं। आखिरी पुष्ट संपर्क: पिछला रविवार 18:40।";

  function norm(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  function t(text) {
    if (lang !== "hi") return text;
    var hit = TEXT[norm(text)];
    return hit !== undefined ? hit : text;
  }

  var SKIP_SELECTOR = "script, style, #narrCaption, #updatesList, textarea";

  function applyStatic() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent || parent.closest(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      if (lang === "hi") {
        if (!originals.has(node)) originals.set(node, node.nodeValue);
        var hit = TEXT[norm(originals.get(node))];
        if (hit !== undefined) node.nodeValue = node.nodeValue.replace(/^\s+/, function (m) { return m; }).replace(/\s+$/, function (m) { return m; });
        if (hit !== undefined) {
          var orig = originals.get(node);
          var lead = (orig.match(/^\s+/) || [""])[0];
          var trail = (orig.match(/\s+$/) || [""])[0];
          node.nodeValue = lead + hit + trail;
        }
      } else if (originals.has(node)) {
        node.nodeValue = originals.get(node);
      }
    });
    // aria-labels / titles on static controls.
    document.querySelectorAll("[aria-label], [title], [placeholder]").forEach(function (el) {
      ["aria-label", "title", "placeholder"].forEach(function (attr) {
        var val = el.getAttribute(attr);
        if (!val) return;
        var key = attr + "|" + el.tagName + "|" + Math.round(el.getBoundingClientRect().left);
        if (lang === "hi") {
          if (!el.dataset["i18nOrig" + attr.replace("-", "")]) {
            el.dataset["i18nOrig" + attr.replace("-", "")] = val;
          }
          var hit2 = TEXT[norm(el.dataset["i18nOrig" + attr.replace("-", "")])];
          if (hit2 !== undefined) el.setAttribute(attr, hit2);
        } else {
          var orig2 = el.dataset["i18nOrig" + attr.replace("-", "")];
          if (orig2) el.setAttribute(attr, orig2);
        }
        void key;
      });
    });
  }

  function setLang(v) {
    lang = v === "hi" ? "hi" : "en";
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    document.documentElement.lang = lang;
    listeners.forEach(function (fn) {
      try { fn(lang); } catch (e) { /* listener errors must not break switching */ }
    });
    applyStatic();
    renderLangButton();
  }

  function renderLangButton() {
    var btn = document.getElementById("langBtn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", lang === "hi" ? "true" : "false");
    btn.title = lang === "hi"
      ? "भाषा: हिंदी। English के लिए क्लिक करें"
      : "Narration language: English. Click for Hindi";
    var label = btn.querySelector(".lang-label");
    if (label) label.textContent = lang === "hi" ? "हिंदी" : "EN";
  }

  function toggle() {
    setLang(lang === "hi" ? "en" : "hi");
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  function init() {
    document.documentElement.lang = lang;
    renderLangButton();
    if (lang === "hi") applyStatic();
    var langBtn = document.getElementById("langBtn");
    if (langBtn) {
      langBtn.addEventListener("click", function () { toggle(); });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    t: t,
    applyStatic: applyStatic,
    setLang: setLang,
    getLang: function () { return lang; },
    lang: function () { return lang; },
    toggle: toggle,
    onChange: onChange,
    norm: norm
  };
})();
