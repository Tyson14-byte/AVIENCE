/* ============================================================
   Loop — tiny i18n (English · हिंदी · मराठी)
   Applies [data-i18n], [data-i18n-html], [data-i18n-aria] and
   [data-i18n-placeholder]. Other scripts can call LOOP_I18N.t().
   ============================================================ */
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
      "guide.placeholder": "e.g. where do I add a medicine?"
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
      "guide.placeholder": "जैसे: दवा कहाँ जोड़ें?"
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
      "guide.placeholder": "उदा. औषध कुठे जोडायचं?"
    }
  };

  var lang = load();

  function load() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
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
