window.LOOP_I18N = (function () {
  "use strict";

  var STORAGE_KEY = "loop.lang";

  var DICT = {
    en: {
      "nav.problem": "Problem",
      "nav.loop": "The loop",
      "nav.consult": "Consult",
      "nav.shop": "Shop",
      "nav.privacy": "Privacy",
      "nav.escalation": "Escalation",
      "nav.care": "Care",
      "nav.runDemo": "Run the demo",
      "nav.openConsult": "Open consult",

      "hero.eyebrow": "A care-coordination agent",
      "hero.title": "Promises are not <em>proof.</em>",
      "hero.play": "Play the week",
      "hero.design": "See the design",
      "hero.meta1": "Consent-filtered views",
      "hero.meta2": "One owner per task",
      "hero.meta3": "Never gives medical advice",

      "demo.eyebrow": "03 · Consult",
      "demo.title": "One week with Mr Rao.",
      "demo.lede": "Same events. Two systems. Watch what changes when a promise gets an owner.",
      "demo.modeLoop": "With Loop",
      "demo.modeChat": "Group chat",
      "demo.play": "Play",
      "demo.pause": "Pause",
      "demo.soundOn": "Mute sound",
      "demo.soundOff": "Unmute sound",
      "demo.prev": "Previous step",
      "demo.next": "Next step",
      "demo.restart": "Restart the week",

      "shop.short": "Care shop",
      "shop.eyebrow": "04 · Care shop",
      "shop.title": "Everything the loop needs,<br><em>in one place.</em>",
      "shop.lede": "After the care is coordinated, the practical bits live here: medicines, devices and a consult that reaches the clinic. Availability is checked against pharmacy pages with Olostep when the API is connected.",
      "shop.consult": "Consult",
      "shop.chipAll": "All",
      "shop.chipMedicines": "Medicines",
      "shop.chipDevices": "Devices",
      "shop.chipKits": "Care kits",
      "shop.featuredTag": "The care kit",
      "shop.featuredTitle": "Built for the week<br>between visits.",
      "shop.featuredText": "A pill organiser, a BP cuff and the medicines on the plan — picked together.",
      "shop.oneTag": "One tap",
      "shop.oneTitle": "Add it to the consult.",
      "shop.oneText": "No forms. Pick a medicine, check availability, send it to Dr. Nair’s clinic.",
      "shop.openConsult": "Open consult",
      "shop.products": "Care essentials",
      "shop.items": "{n} items",
      "shop.item": "{n} item",
      "shop.olostepTitle": "Availability verified with Olostep",
      "shop.olostepSub": "Live pharmacy sources when the API is connected · labelled demo snapshots otherwise.",
      "shop.olostepIdle": "No checks yet this session. Pick a product and press Check.",
      "shop.creditsLine": "Olostep credits · {est} estimated · {charged} charged",
      "shop.creditsNone": "Olostep credits · none used this session",
      "shop.creditsUnavailable": "Olostep credits unavailable offline.",

      "shop.addToConsult": "Add to consult",
      "shop.inConsult": "In consult",
      "shop.check": "Check",
      "shop.addedToast": "{name} added to consult",
      "shop.checking": "Checking {name} against pharmacy sources…",
      "shop.snapshot": "Snapshot",
      "shop.verifiedLive": "Verified live",
      "shop.noExcerpt": "No excerpt returned.",
      "shop.credits": "{n} credits",
      "shop.fallbackReceipt": "labelled fallback · not a live price",
      "shop.liveReceipt": "live source receipt",
      "shop.qtyLess": "Remove one {name}",
      "shop.qtyMore": "Add one more {name}",

      "consult.title": "Your consult",
      "consult.close": "Close consult",
      "consult.forClinic": "For Dr. Nair’s clinic",
      "consult.consented": "consented",
      "consult.emptyTitle": "Nothing here yet.",
      "consult.emptyText": "Add a medicine or device from the shop and it lands in this consult.",
      "consult.noteSummary": "Add a note (optional)",
      "consult.notePlaceholder": "e.g. Please deliver to Flat 3B before Friday.",
      "consult.hint": "Shared only with Dr. Nair’s clinic. Mr Rao can revoke access anytime.",
      "consult.total": "Estimated",
      "consult.send": "Send to consult",
      "consult.sentTitle": "Consult {id} sent",
      "consult.sentLive": "Logged in the audit chain · Dr. Nair’s clinic can review it.",
      "consult.sentDemo": "Demo mode: saved in this browser only.",

      "care.surveillance": "Under care surveillance",
      "care.doctor": "Doctor",
      "care.prescription": "Prescription",
      "care.nextReview": "Next review",
      "care.refill": "Refill",
      "care.note": "Consent-filtered: the clinic sees medicines and schedule; the neighbour sees only the visit task.",
      "care.openMaps": "Open in Maps",
      "care.eyebrow": "07 · Care",
      "care.title": "One person.<br>One doctor. <em>One plan.</em>",
      "care.lede": "Everything about Mr Rao’s care in one place: prescription, next review, medicine reminders, practical help and the clinic consult. Each person sees only what he allowed.",
      "care.location": "Location",
      "care.helpTitle": "Practical help",
      "care.helpOpen": "2 open",
      "care.promised": "Promised",
      "care.confirmed": "Confirmed",
      "care.done": "Done",
      "care.askHelp": "Ask for help",
      "care.clinicTitle": "Clinic consult",
      "care.map": "Map",
      "care.nextSlot": "Next slot",
      "care.startConsult": "Start a consult",

      "guide.fab": "Need help?",
      "guide.title": "Loop guide",
      "guide.sub": "Ask what to use on this site",
      "guide.placeholder": "e.g. where do I add a medicine?",
      "focus.pill": "Featured story",
      "focus.title": "How Loop turns a missed call into a confirmed visit",
      "focus.read": "Read more",
      "focus.card1": "Missed calls: what two unanswered mornings can trigger",
      "focus.card2": "Medicine routine: taken, missed, and followed up",
      "focus.card3": "Consent: who sees health notes, and who does not",
      "focus.art": "Illustration of hands holding a phone after a missed call",
      "agent.title": "Talk to Helper",
      "agent.sub": "voice agent · English / Hindi",
      "agent.hello": "Hello, I am Helper. How are you feeling today? Have you taken your medicine and gone for your walk?",
      "agent.chipMedicine": "I took my medicine",
      "agent.chipDizzy": "I feel dizzy, please help",
      "agent.chipCall": "Please call my daughter",
      "agent.label": "Message Helper",
      "agent.placeholder": "Type or speak to Helper…",
      "agent.send": "Send",
      "agent.speak": "Speak",
      "agent.you": "You",
      "agent.thinking": "Helper is thinking…",
      "agent.listening": "Listening… please speak now.",
      "agent.micUnsupported": "Voice input is not available in this browser. Please type instead.",
      "agent.offline": "Loop agent is offline on this page.",
      "agent.offlineReply": "I am in demo mode here. Connect the backend and I can talk with you properly.",
      "agent.name": "Helper",
      "nav.agent": "Helper",
      "agent.sectionTitle": "Talk to Helper.",
      "agent.sectionLede": "Ask about medicine, a walk, or help contacting family, neighbours or the clinic. Helper replies in English or Hindi and alerts the right people when needed."
    },

    hi: {
      "nav.problem": "समस्या",
      "nav.loop": "द लूप",
      "nav.consult": "परामर्श",
      "nav.shop": "दुकान",
      "nav.privacy": "गोपनीयता",
      "nav.escalation": "एस्केलेशन",
      "nav.care": "देखभाल",
      "nav.runDemo": "डेमो चलाएँ",
      "nav.openConsult": "परामर्श खोलें",

      "hero.eyebrow": "देखभाल-समन्वय एजेंट",
      "hero.title": "वादे <em>सबूत</em> नहीं होते।",
      "hero.play": "हफ़्ता चलाएँ",
      "hero.design": "डिज़ाइन देखें",
      "hero.meta1": "सहमति से छँटे दृश्य",
      "hero.meta2": "हर काम का एक ज़िम्मेदार",
      "hero.meta3": "कभी मेडिकल सलाह नहीं देता",

      "demo.eyebrow": "03 · परामर्श",
      "demo.title": "मिस्टर राव के साथ एक हफ़्ता।",
      "demo.lede": "वही घटनाएँ। दो सिस्टम। देखिए जब वादे को ज़िम्मेदार मिलता है तो क्या बदलता है।",
      "demo.modeLoop": "लूप के साथ",
      "demo.modeChat": "ग्रुप चैट",
      "demo.play": "चलाएँ",
      "demo.pause": "रोकें",
      "demo.soundOn": "आवाज़ बंद करें",
      "demo.soundOff": "आवाज़ चालू करें",
      "demo.prev": "पिछला चरण",
      "demo.next": "अगला चरण",
      "demo.restart": "हफ़्ता फिर से चलाएँ",

      "shop.short": "देखभाल दुकान",
      "shop.eyebrow": "04 · देखभाल दुकान",
      "shop.title": "लूप को जो चाहिए,<br><em>सब एक जगह।</em>",
      "shop.lede": "देखभाल तय होने के बाद काम की चीज़ें यहाँ हैं: दवाइयाँ, डिवाइस और एक परामर्श जो क्लिनिक तक पहुँचता है। API जुड़ा हो तो उपलब्धता Olostep से फार्मेसी पेजों पर जाँची जाती है।",
      "shop.consult": "परामर्श",
      "shop.chipAll": "सभी",
      "shop.chipMedicines": "दवाइयाँ",
      "shop.chipDevices": "डिवाइस",
      "shop.chipKits": "देखभाल किट",
      "shop.featuredTag": "देखभाल किट",
      "shop.featuredTitle": "दौरों के बीच के<br>हफ़्ते के लिए बना।",
      "shop.featuredText": "पिल ऑर्गनाइज़र, बीपी कफ़ और प्लान की दवाइयाँ — एक साथ चुनी हुई।",
      "shop.oneTag": "एक टैप",
      "shop.oneTitle": "इसे परामर्श में जोड़ें।",
      "shop.oneText": "कोई फ़ॉर्म नहीं। दवा चुनें, उपलब्धता जाँचें, डॉ. नायर की क्लिनिक को भेजें।",
      "shop.openConsult": "परामर्श खोलें",
      "shop.products": "देखभाल की ज़रूरतें",
      "shop.items": "{n} वस्तुएँ",
      "shop.item": "{n} वस्तु",
      "shop.olostepTitle": "Olostep से उपलब्धता जाँची गई",
      "shop.olostepSub": "API जुड़ा हो तो फार्मेसी के लाइव स्रोत · वरना लेबल किए डेमो स्नैपशॉट।",
      "shop.olostepIdle": "इस सेशन में अभी कोई जाँच नहीं। प्रोडक्ट चुनें और Check दबाएँ।",
      "shop.creditsLine": "Olostep क्रेडिट · {est} अनुमानित · {charged} खर्च",
      "shop.creditsNone": "Olostep क्रेडिट · इस सेशन में कुछ खर्च नहीं",
      "shop.creditsUnavailable": "ऑफ़लाइन Olostep क्रेडिट उपलब्ध नहीं।",

      "shop.addToConsult": "परामर्श में जोड़ें",
      "shop.inConsult": "परामर्श में",
      "shop.check": "जाँचें",
      "shop.addedToast": "{name} परामर्श में जोड़ा गया",
      "shop.checking": "{name} को फार्मेसी स्रोतों से जाँचा जा रहा है…",
      "shop.snapshot": "स्नैपशॉट",
      "shop.verifiedLive": "लाइव जाँचा गया",
      "shop.noExcerpt": "कोई अंश नहीं मिला।",
      "shop.credits": "{n} क्रेडिट",
      "shop.fallbackReceipt": "लेबल किया फ़ॉलबैक · लाइव कीमत नहीं",
      "shop.liveReceipt": "लाइव स्रोत रसीद",
      "shop.qtyLess": "{name} एक कम करें",
      "shop.qtyMore": "{name} एक और जोड़ें",

      "consult.title": "आपका परामर्श",
      "consult.close": "परामर्श बंद करें",
      "consult.forClinic": "डॉ. नायर की क्लिनिक के लिए",
      "consult.consented": "सहमति दी",
      "consult.emptyTitle": "अभी यहाँ कुछ नहीं।",
      "consult.emptyText": "दुकान से दवा या डिवाइस जोड़ें और वह इस परामर्श में आ जाएगा।",
      "consult.noteSummary": "नोट जोड़ें (वैकल्पिक)",
      "consult.notePlaceholder": "जैसे: फ्लैट 3B पर शुक्रवार से पहले पहुँचाएँ।",
      "consult.hint": "सिर्फ़ डॉ. नायर की क्लिनिक के साथ साझा। मिस्टर राव कभी भी अनुमति वापस ले सकते हैं।",
      "consult.total": "अनुमानित",
      "consult.send": "परामर्श भेजें",
      "consult.sentTitle": "परामर्श {id} भेजा गया",
      "consult.sentLive": "ऑडिट चेन में दर्ज · डॉ. नायर की क्लिनिक इसे देख सकती है।",
      "consult.sentDemo": "डेमो मोड: सिर्फ़ इस ब्राउज़र में सहेजा गया।",

      "care.surveillance": "देखभाल निगरानी में",
      "care.doctor": "डॉक्टर",
      "care.prescription": "पर्चा",
      "care.nextReview": "अगली जाँच",
      "care.refill": "रीफ़िल",
      "care.note": "सहमति से छँटा: क्लिनिक को दवाइयाँ और समय दिखता है; पड़ोसी को सिर्फ़ दौरे का काम।",
      "care.openMaps": "मैप में खोलें",
      "care.eyebrow": "07 · देखभाल",
      "care.title": "एक व्यक्ति।<br>एक डॉक्टर। <em>एक योजना।</em>",
      "care.lede": "मिस्टर राव की देखभाल की हर चीज़ एक जगह: पर्चा, अगली जाँच, दवा रिमाइंडर, व्यावहारिक मदद और क्लिनिक परामर्श। हर व्यक्ति वही देखता है जो उन्होंने अनुमति दी।",
      "care.location": "स्थान",
      "care.helpTitle": "व्यावहारिक मदद",
      "care.helpOpen": "2 खुले",
      "care.promised": "वादा",
      "care.confirmed": "पक्का",
      "care.done": "हो गया",
      "care.askHelp": "मदद माँगें",
      "care.clinicTitle": "क्लिनिक परामर्श",
      "care.map": "नक्शा",
      "care.nextSlot": "अगला स्लॉट",
      "care.startConsult": "परामर्श शुरू करें",

      "guide.fab": "मदद चाहिए?",
      "guide.title": "लूप गाइड",
      "guide.sub": "पूछें कि साइट पर क्या इस्तेमाल करें",
      "guide.placeholder": "जैसे: दवा कहाँ जोड़ें?",
      "focus.pill": "विशेष कहानी",
      "focus.title": "Loop छूटी कॉल को पुष्ट मुलाकात में कैसे बदलता है",
      "focus.read": "और पढ़ें",
      "focus.card1": "छूटी कॉलें: दो अनुत्तरित सुबहें क्या शुरू कर सकती हैं",
      "focus.card2": "दवा दिनचर्या: ली गई, छूटी, और फॉलो-अप",
      "focus.card3": "सहमति: स्वास्थ्य नोट्स कौन देखता है, और कौन नहीं",
      "focus.art": "हाथों में फोन पकड़े, छूटी कॉल के बाद का चित्र",
      "agent.title": "Helper से बात करें",
      "agent.sub": "वॉइस एजेंट · English / Hindi",
      "agent.hello": "नमस्ते, मैं Helper हूँ। आज आप कैसा महसूस कर रहे हैं? क्या आपने दवा ली और सैर की?",
      "agent.chipMedicine": "मैंने दवा ले ली",
      "agent.chipDizzy": "मुझे चक्कर आ रहे हैं, कृपया मदद करें",
      "agent.chipCall": "कृपया मेरी बेटी को कॉल करें",
      "agent.label": "Helper को संदेश लिखें",
      "agent.placeholder": "Helper को लिखें या बोलें…",
      "agent.send": "भेजें",
      "agent.speak": "बोलें",
      "agent.you": "आप",
      "agent.thinking": "Helper सोच रहा है…",
      "agent.listening": "सुन रहा हूँ… कृपया अब बोलें।",
      "agent.micUnsupported": "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया लिखें।",
      "agent.offline": "Loop एजेंट इस पेज पर ऑफलाइन है।",
      "agent.offlineReply": "मैं यहाँ डेमो मोड में हूँ। बैकएंड कनेक्ट करें और मैं ठीक से बात करूँगा।",
      "agent.name": "Helper",
      "nav.agent": "Helper",
      "agent.sectionTitle": "Helper से बात करें।",
      "agent.sectionLede": "दवा, सैर, या परिवार, पड़ोसियों या क्लिनिक से संपर्क में मदद के बारे में पूछें। Helper English या Hindi में जवाब देता है और ज़रूरत पड़ने पर सही लोगों को सूचित करता है।"
    },

    mr: {
      "nav.problem": "समस्या",
      "nav.loop": "लूप",
      "nav.consult": "सल्ला",
      "nav.shop": "दुकान",
      "nav.privacy": "गोपनीयता",
      "nav.escalation": "एस्कलेशन",
      "nav.care": "काळजी",
      "nav.runDemo": "डेमो चालवा",
      "nav.openConsult": "सल्ला उघडा",

      "hero.eyebrow": "काळजी-समन्वय एजंट",
      "hero.title": "वचने <em>पुरावा</em> नसतात.",
      "hero.play": "आठवडा चालवा",
      "hero.design": "डिझाइन पहा",
      "hero.meta1": "संमतीनुसार दृश्य",
      "hero.meta2": "प्रत्येक कामाला एक जबाबदार",
      "hero.meta3": "कधीही वैद्यकीय सल्ला देत नाही",

      "demo.eyebrow": "03 · सल्ला",
      "demo.title": "मिस्टर रावांसोबत एक आठवडा.",
      "demo.lede": "तीच घटना. दोन पद्धती. वचनाला जबाबदार मिळाल्यावर काय बदलतं ते पाहा.",
      "demo.modeLoop": "लूपसोबत",
      "demo.modeChat": "ग्रुप चॅट",
      "demo.play": "चालवा",
      "demo.pause": "थांबवा",
      "demo.soundOn": "आवाज बंद करा",
      "demo.soundOff": "आवाज सुरू करा",
      "demo.prev": "मागील पायरी",
      "demo.next": "पुढील पायरी",
      "demo.restart": "आठवडा पुन्हा चालवा",

      "shop.short": "काळजी दुकान",
      "shop.eyebrow": "04 · काळजी दुकान",
      "shop.title": "लूपला जे हवं,<br><em>सगळं एकाच ठिकाणी.</em>",
      "shop.lede": "काळजी ठरल्यानंतर कामाच्या गोष्टी इथे आहेत: औषधं, उपकरणं आणि क्लिनिकपर्यंत पोहोचणारा सल्ला. API जोडलेलं असेल तर उपलब्धता Olostep कडून फार्मसी पानांवर तपासली जाते.",
      "shop.consult": "सल्ला",
      "shop.chipAll": "सर्व",
      "shop.chipMedicines": "औषधे",
      "shop.chipDevices": "उपकरणे",
      "shop.chipKits": "काळजी किट",
      "shop.featuredTag": "काळजी किट",
      "shop.featuredTitle": "भेटींमधल्या आठवड्यासाठी<br>बनवलेलं.",
      "shop.featuredText": "पिल ऑर्गनायझर, बीपी कफ आणि प्लॅनमधली औषधं — एकत्र निवडलेली.",
      "shop.oneTag": "एक टॅप",
      "shop.oneTitle": "हे सल्ल्यात जोडा.",
      "shop.oneText": "फॉर्म नाही. औषध निवडा, उपलब्धता तपासा, डॉ. नायर यांच्या क्लिनिकला पाठवा.",
      "shop.openConsult": "सल्ला उघडा",
      "shop.products": "काळजीच्या गरजा",
      "shop.items": "{n} वस्तू",
      "shop.item": "{n} वस्तू",
      "shop.olostepTitle": "Olostep कडून उपलब्धता तपासली",
      "shop.olostepSub": "API जोडलेलं असेल तर फार्मसीचे लाइव्ह स्रोत · नाहीतर खूण केलेले डेमो स्नॅपशॉट.",
      "shop.olostepIdle": "या सत्रात अजून तपासणी नाही. उत्पाद निवडा आणि Check दाबा.",
      "shop.creditsLine": "Olostep क्रेडिट · {est} अंदाजे · {charged} खर्च",
      "shop.creditsNone": "Olostep क्रेडिट · या सत्रात काही खर्च नाही",
      "shop.creditsUnavailable": "ऑफलाइन Olostep क्रेडिट उपलब्ध नाही.",

      "shop.addToConsult": "सल्ल्यात जोडा",
      "shop.inConsult": "सल्ल्यात आहे",
      "shop.check": "तपासा",
      "shop.addedToast": "{name} सल्ल्यात जोडलं",
      "shop.checking": "{name} फार्मसी स्रोतांकडून तपासत आहोत…",
      "shop.snapshot": "स्नॅपशॉट",
      "shop.verifiedLive": "लाइव्ह तपासलं",
      "shop.noExcerpt": "कोणताही अंश मिळाला नाही.",
      "shop.credits": "{n} क्रेडिट",
      "shop.fallbackReceipt": "खूण केलेला फॉलबॅक · लाइव्ह किंमत नाही",
      "shop.liveReceipt": "लाइव्ह स्रोत पावती",
      "shop.qtyLess": "{name} एक कमी करा",
      "shop.qtyMore": "{name} अजून एक जोडा",

      "consult.title": "तुमचा सल्ला",
      "consult.close": "सल्ला बंद करा",
      "consult.forClinic": "डॉ. नायर यांच्या क्लिनिकसाठी",
      "consult.consented": "संमती दिली",
      "consult.emptyTitle": "इथे अजून काही नाही.",
      "consult.emptyText": "दुकानातून औषध किंवा उपकरण जोडा, ते या सल्ल्यात येईल.",
      "consult.noteSummary": "टीप जोडा (ऐच्छिक)",
      "consult.notePlaceholder": "उदा. फ्लॅट 3B वर शुक्रवारपूर्वी पोहोचवा.",
      "consult.hint": "फक्त डॉ. नायर यांच्या क्लिनिकसोबत शेअर. मिस्टर राव कधीही परवानगी मागे घेऊ शकतात.",
      "consult.total": "अंदाजे",
      "consult.send": "सल्ला पाठवा",
      "consult.sentTitle": "सल्ला {id} पाठवला",
      "consult.sentLive": "ऑडिट साखळीत नोंद · डॉ. नायर यांचं क्लिनिक हे पाहू शकतं.",
      "consult.sentDemo": "डेमो मोड: फक्त या ब्राउझरमध्ये साठवलं.",

      "care.surveillance": "काळजी देखरेखीखाली",
      "care.doctor": "डॉक्टर",
      "care.prescription": "प्रिस्क्रिप्शन",
      "care.nextReview": "पुढील तपासणी",
      "care.refill": "रिफिल",
      "care.note": "संमतीनुसार: क्लिनिकला औषधं आणि वेळ दिसतो; शेजाऱ्याला फक्त भेटीचं काम.",
      "care.openMaps": "नकाशात उघडा",
      "care.eyebrow": "07 · काळजी",
      "care.title": "एक व्यक्ती.<br>एक डॉक्टर. <em>एक योजना.</em>",
      "care.lede": "मिस्टर रावांच्या काळजीचं सगळं एकाच ठिकाणी: प्रिस्क्रिप्शन, पुढील तपासणी, औषध रिमाइंडर, व्यवहार्य मदत आणि क्लिनिक सल्ला. प्रत्येकाला फक्त परवानगी दिलेलं दिसतं.",
      "care.location": "ठिकाण",
      "care.helpTitle": "व्यवहार्य मदत",
      "care.helpOpen": "2 उघडे",
      "care.promised": "वचन",
      "care.confirmed": "नक्की",
      "care.done": "झालं",
      "care.askHelp": "मदत मागा",
      "care.clinicTitle": "क्लिनिक सल्ला",
      "care.map": "नकाशा",
      "care.nextSlot": "पुढील स्लॉट",
      "care.startConsult": "सल्ला सुरू करा",

      "guide.fab": "मदत हवी?",
      "guide.title": "लूप मार्गदर्शक",
      "guide.sub": "साइटवर काय वापरायचं ते विचारा",
      "guide.placeholder": "उदा. औषध कुठे जोडायचं?",
      "focus.pill": "विशेष कथा",
      "focus.title": "Loop चुकलेली कॉल पुष्ट भेटीत कशी बदलतो",
      "focus.read": "अधिक वाचा",
      "focus.card1": "चुकलेल्या कॉल: दोन न उत्तरलेल्या सकाळी काय घडू शकते",
      "focus.card2": "औषध दिनचर्या: घेतली, चुकली, आणि फॉलो-अप",
      "focus.card3": "संमती: आरोग्य नोंदी कोणाला दिसतात आणि कोणाला नाही",
      "focus.art": "हातात फोन घेतलेल्या, चुकलेल्या कॉलनंतरचे चित्र",
      "agent.title": "Helper शी बोला",
      "agent.sub": "व्हॉइस एजंट · English / Hindi",
      "agent.hello": "नमस्ते, मी Helper आहे. आज तुम्हाला कसं वाटतंय? तुम्ही औषध घेतलं आणि फेरफटका मारलात का?",
      "agent.chipMedicine": "मी औषध घेतलं",
      "agent.chipDizzy": "मला चक्कर येत आहेत, कृपया मदत करा",
      "agent.chipCall": "कृपया माझ्या मुलीला कॉल करा",
      "agent.label": "Helper ला संदेश पाठवा",
      "agent.placeholder": "Helper ला लिहा किंवा बोला…",
      "agent.send": "पाठवा",
      "agent.speak": "बोला",
      "agent.you": "तुम्ही",
      "agent.thinking": "Helper विचार करतोय…",
      "agent.listening": "ऐकतोय… कृपया आता बोला.",
      "agent.micUnsupported": "या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही. कृपया लिहा.",
      "agent.offline": "Loop एजंट या पेजवर ऑफलाइन आहे.",
      "agent.offlineReply": "मी इथे डेमो मोडमध्ये आहे. बॅकएंड कनेक्ट करा आणि मी नीट बोलेन.",
      "agent.name": "Helper",
      "nav.agent": "Helper",
      "agent.sectionTitle": "Helper शी बोला.",
      "agent.sectionLede": "औषध, फेरफटका, किंवा कुटुंब, शेजारी किंवा क्लिनिकशी संपर्क साधण्याबद्दल विचारा. Helper English किंवा Hindi मध्ये उत्तर देतो आणि गरज असेल तिथे योग्य लोकांना सूचित करतो."
    }
  };

  var lang = load();

  function load() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem("loop-lang");
      if (saved && DICT[saved]) return saved;
    } catch (e) { /* ignore */ }
    return "en";
  }

  function save() {
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
  }

  function t(key, vars) {
    var table = DICT[lang] || DICT.en;
    var text = table[key] || DICT.en[key] || key;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] !== undefined ? String(vars[k]) : m;
    });
  }

  function apply(root) {
    var scope = root || document;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n]"), function (el) {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-html]"), function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n-html"));
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-aria]"), function (el) {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-i18n-placeholder]"), function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    document.documentElement.lang = lang;
  }

  function syncButtons() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang]"), function (btn) {
      var active = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function set(next) {
    if (!DICT[next] || next === lang) return;
    lang = next;
    save();
    if (window.LoopI18n && typeof window.LoopI18n.setLang === "function") {
      window.LoopI18n.setLang(lang);
    }
    apply();
    syncButtons();
    document.dispatchEvent(new CustomEvent("loop:langchange", { detail: { lang: lang } }));
  }

  function bind() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-lang]"), function (btn) {
      btn.addEventListener("click", function () { set(btn.getAttribute("data-lang")); });
    });
  }

  function init() {
    if (window.LoopI18n && typeof window.LoopI18n.setLang === "function") {
      window.LoopI18n.setLang(lang);
    }
    apply();
    syncButtons();
    bind();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return {
    t: t,
    apply: apply,
    set: set,
    get lang() { return lang; },
    languages: Object.keys(DICT)
  };
})();

window.LoopI18n = (function () {
  "use strict";

  var STORAGE_KEY = "loop.lang";
  var lang = "en";
  try {
    var savedLang = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem("loop-lang");
    lang = (savedLang === "hi" || savedLang === "mr") ? savedLang : "en";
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

  var SKIP_SELECTOR = "script, style, #narrCaption, #updatesList, textarea, [data-i18n], [data-i18n-html]";

  function applyStatic() {
    // Fast-path: nothing to translate or restore when English is active.
    if (lang !== "hi" && originals.size === 0) return;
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
        var orig = originals.get(node);
        var hit = TEXT[norm(orig)];
        if (hit !== undefined) {
          var lead = (orig.match(/^\s+/) || [""])[0];
          var trail = (orig.match(/\s+$/) || [""])[0];
          node.nodeValue = lead + hit + trail;
        }
      } else if (originals.has(node)) {
        node.nodeValue = originals.get(node);
      }
    });
    document.querySelectorAll("[aria-label], [title], [placeholder]").forEach(function (el) {
      if (el.hasAttribute("data-i18n-aria") || el.hasAttribute("data-i18n-placeholder")) return;
      ["aria-label", "title", "placeholder"].forEach(function (attr) {
        var val = el.getAttribute(attr);
        if (!val) return;
        var origKey = "i18nOrig" + attr.replace("-", "");
        if (lang === "hi") {
          if (!el.dataset[origKey]) el.dataset[origKey] = val;
          var hit2 = TEXT[norm(el.dataset[origKey])];
          if (hit2 !== undefined) el.setAttribute(attr, hit2);
        } else if (el.dataset[origKey]) {
          el.setAttribute(attr, el.dataset[origKey]);
        }
      });
    });
  }

  function setLang(v) {
    lang = (v === "hi" || v === "mr") ? v : "en";
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    if (!window.LOOP_I18N) document.documentElement.lang = lang;
    listeners.forEach(function (fn) {
      try { fn(lang); } catch (e) { /* listener errors must not break switching */ }
    });
    applyStatic();
  }

  function toggle() {
    setLang(lang === "hi" ? "en" : "hi");
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  function init() {
    if (lang === "hi") applyStatic();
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
