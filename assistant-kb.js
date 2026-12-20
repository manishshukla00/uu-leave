// ==========================================================
// UU LEAVE ASSISTANT — RULES KNOWLEDGE (from UU Ordinance 2026, Service Ordinance 2: Leave)
//
// Each entry:
//   id   : short name
//   n    : names of the topic (used to make many sample questions automatically)
//   k    : extra keywords (Hinglish / Hindi / English)
//   q    : sample questions (shown as suggestions)
//   for  : who the rule is for: 'F' faculty, 'S' non-teaching staff, 'H' hostel/gate staff
//          (no "for" = everyone). A normal faculty/staff member is told only HIS rules;
//          Dean / VC / HR / HOD (authorities) can read every rule.
//   a    : the answer (HTML)
//
// Beginner tip: to change an answer, edit "a". To add a topic, copy one block.
// ==========================================================

export const RULES_KB = [
  { id: 'general', n: ['leave rule', 'leave policy', 'ordinance'], k: ['adhikar', 'right', 'discretion', 'niyam', 'नियम'],
    q: ['leave ke general niyam kya hai', 'kya leave mera adhikar hai', 'leave kaun sanction karta hai'],
    a: '<b>सामान्य नियम (Ordinance 2026, Service Ordinance 2):</b> leave VC या उनके nominee के विवेक (discretion) पर, काम की ज़रूरत देखकर दी जाती है — इसे अधिकार (right) के रूप में claim नहीं कर सकते। University और students के काम को प्राथमिकता देनी है। Holidays: Academic Calendar के अनुसार।' },

  { id: 'cl', for: 'FS', n: ['cl', 'casual leave', 'आकस्मिक अवकाश'], k: ['casual', 'आकस्मिक', 'सीएल', 'कैजुअल'],
    q: ['cl kitni milti hai', 'ek mahine me kitni cl le sakte hai', 'pehle saal me cl kitni', 'cl lapse hoti hai kya', 'cl kab tak valid hai'],
    a: '<b>CL (Casual Leave):</b> एक academic year (1 Aug – 31 Jul) में अधिकतम <b>8 दिन</b>।<br>• Faculty: teaching period में महीने में <b>1 से ज़्यादा CL नहीं</b> (विशेष स्थिति में VC/PVC की अनुमति से)।<br>• पहले साल: हर पूरे किए महीने पर 1 CL (pro-rata)।<br>• Half day: urgent स्थिति में; ½ दिन present गिने जाने के लिए campus में कम से कम 4 घंटे रहना ज़रूरी; duties पहले से arrange करें (faculty उस दिन के theory lectures ज़रूर लें)।<br>• Academic year के अंत में CL <b>lapse</b> हो जाती है (आगे नहीं जुड़ती)।' },

  { id: 'cl_hostel', for: 'H', n: ['hostel cl', 'gate staff cl', 'hostel staff leave'], k: ['hostel', 'gate', 'warden', 'guard'],
    q: ['hostel staff ko cl kitni milti hai', 'gate staff ki leave'],
    a: '<b>Hostel / Gate staff की CL:</b> महीने में अधिकतम <b>3 दिन</b> (Sunday और University holidays सहित), साल में अधिकतम <b>30 दिन</b>।' },

  { id: 'el', for: 'S', n: ['el', 'earned leave', 'अर्जित अवकाश'], k: ['earned', '36', 'अर्जित', 'ईएल', 'अर्जित'],
    q: ['el kitni milti hai', 'el kab se milti hai', '36 din wali leave', 'el kitni jama ho sakti hai', 'el kam se kam kitne din'],
    a: '<b>EL (Earned Leave) — सिर्फ़ Non-Teaching (office / technical) staff:</b><br>• नौकरी के <b>12 महीने पूरे होने के बाद ही</b> मिलती है।<br>• <b>12 दिन</b> प्रति academic year; अधिकतम <b>36 दिन</b> तक जमा (LWP की अवधि गिनती में नहीं)।<br>• एक बार में कम से कम <b>3 दिन</b>।<br>• Head of Institution को पहले सूचना और पूर्व स्वीकृति ज़रूरी; VC, HOD की सिफ़ारिश पर देते हैं।<br>• Teaching period में नहीं — केवल विशेष स्थिति में Head की अनुमति से।' },

  { id: 'vacation', for: 'F', n: ['vacation', 'summer vacation', 'winter vacation', 'vl', 'अवकाश'], k: ['summer', 'winter', 'garmi', 'sardi', 'छुट्टियाँ', 'slot', '25', 'वेकेशन', 'ग्रीष्मकालीन', 'शीतकालीन'],
    q: ['vacation kitne din ki hoti hai', 'summer vacation kitni', 'winter vacation kitni', 'vacation slot kaise chune', 'pehle saal vacation milti hai kya'],
    a: '<b>Vacation (सिर्फ़ Faculty):</b><br>• पूरी vacation नौकरी के <b>12 महीने बाद</b>।<br>• साल में अधिकतम <b>25 दिन</b> (Summer + Winter मिलाकर), academic ज़रूरत के अनुसार।<br>• पहले साल: pro-rata, VC तय करते हैं।<br>• तारीख़ें / slots Dean तय करते हैं — app में 🏖️ <b>Vacation Slots</b> से अपना slot चुनें (हर season एक)।<br>• Vacation में काम करना पड़ा तो न ली गई vacation <b>PL</b> में बदल जाती है।' },

  { id: 'pl', for: 'F', n: ['pl', 'privilege leave'], k: ['privilege', 'convert'],
    q: ['pl kya hai', 'pl kab milti hai', 'ek baar me kitni pl le sakte hai'],
    a: '<b>PL (Privilege Leave) — Faculty:</b> vacation में duty करने से जो vacation नहीं ले पाए, वह PL बन जाती है। अगले academic year के non-teaching period में ले सकते हैं। PL 15 दिन से ज़्यादा हो तो एक बार में अधिकतम <b>15 दिन</b>, बाकी उसी साल बाद में।' },

  { id: 'study', for: 'F', n: ['study leave', 'अध्ययन अवकाश'], k: ['study', 'phd', 'mtech', 'm.tech', 'noc', 'exam'],
    q: ['study leave kitni milti hai', 'phd ke liye leave', 'study leave ki sharten', 'noc kaise milega'],
    a: '<b>Study Leave (Faculty):</b><br>• <b>3+ साल</b> की सेवा पर <b>7 दिन</b> प्रति साल।<br>• Part-time M.Tech / PhD / D.Phil के लिए Head of Institution से <b>NOC</b>।<br>• course के बाद कम से कम <b>1 साल</b> सेवा करने का लिखित undertaking।<br>• चयन होने पर 2 महीने का वेतन या original documents (High School, Inter, Graduation) जमा; commitment पूरा होने पर वापस।<br>• लगातार अधिकतम 2 academic years; उससे आगे Head / Management तय करेंगे।' },

  { id: 'co', for: 'FS', n: ['comp off', 'compensatory off', 'co', 'comp-off'], k: ['compoff', 'compensatory', 'holiday duty', 'sunday duty', 'कॉम्प', 'प्रतिपूरक'],
    q: ['comp off kaise milta hai', 'holiday par kaam kiya to leave', 'comp off kitne din me lena hai', 'cl ko co me badal sakte hai'],
    a: '<b>Compensatory Off (CO):</b><br>• Holiday पर duty, या office time के बाद लगातार <b>4+ घंटे</b> काम पर।<br>• HOD पहले VC को सूचित करें और अगले दिन duty वालों की list भेजें; VC lean days में CO देते हैं।<br>• <b>3 महीने</b> के अंदर लेना है (peak teaching में VC छूट दे सकते हैं)।<br>• Teaching period में नहीं; <b>2 दिन पहले</b> HOD की स्वीकृति।<br>• CL या LWP को बाद में CO में नहीं बदल सकते; extra duty 3 दिन में approve हो; पैसे वाली extra duty पर CO नहीं।<br>• App: 📝 Apply Leave → "Comp-Off Claim" (काम वाला दिन), फिर CO लें।' },

  { id: 'od', n: ['duty leave', 'od', 'on duty', 'osd', 'official duty'], k: ['duty', 'outstation', 'exam duty', 'seminar'],
    q: ['od kaise le', 'bahar official kaam ke liye leave', 'exam duty ke liye leave', 'od me leave katti hai kya'],
    a: '<b>Duty Leave (OD / OSD):</b><br>• स्थानीय official काम: HOD की लिखित स्वीकृति, VC को सूचना।<br>• बाहर (outstation) duty: itinerary और दिन, HOD की सिफ़ारिश के साथ Principal Office से।<br>• दूसरे संस्थान के लिए OD/OSD: VC की पूर्व स्वीकृति; teaching period में avoid करें।<br>• Vacation में पड़ने वाली paid duty, vacation में adjust होगी।<br>• App: उसी दिन या पहले से apply करें; balance नहीं कटता।' },

  { id: 'special', for: 'F', n: ['special leave', 'विशेष अवकाश'], k: ['special', 'family problem', 'illness'],
    q: ['special leave kitni milti hai', 'special leave kab le sakte hai', 'special leave adjust kaise hoti hai'],
    a: '<b>Special Leave (सिर्फ़ Faculty):</b> academic year में अधिकतम <b>10 दिन</b> — बीमारी / पारिवारिक समस्या जैसी स्थिति में। Management के विवेक पर, HOD और VC के माध्यम से। उसी academic year की vacation / holidays में <b>5/3 गुना</b> दिनों से adjust (recover) होती है।' },

  { id: 'maternity', for: 'F', n: ['maternity leave', 'मातृत्व अवकाश'], k: ['maternity', 'pregnancy', 'delivery'],
    q: ['maternity leave kitni milti hai', 'maternity leave ki sharten', 'maternity leave kitni baar'],
    a: '<b>Maternity Leave (महिला Faculty):</b><br>• UU में कम से कम <b>1 साल</b> सेवा।<br>• <b>30 दिन</b> maternity + <b>30 दिन LWP</b> (कुल 60)।<br>• 60 दिन में join करने पर सेवा जारी।<br>• उस semester में कम से कम <b>45 दिन</b> teaching।<br>• पूरी सेवा में अधिकतम <b>2 बार</b>।<br>• बाद में कम से कम 3 साल सेवा, नहीं तो उस अवधि का वेतन लौटाना।' },

  { id: 'short', n: ['short leave', 'sl', 'अल्प अवकाश'], k: ['short', '1 hour', '2 hour', 'ghanta', 'शॉर्ट', 'अल्प'],
    q: ['short leave kitni baar', 'short leave ke niyam', 'teesri short leave par kya hota hai', 'short leave kaise apply kare'],
    a: '<b>Short Leave:</b> (एक चुनें) दिन में 1 घंटे तक — महीने में अधिकतम <b>2 बार</b>, या 2 घंटे तक — महीने में <b>1 बार</b>।<br>• Lunch hour के साथ नहीं जोड़ सकते।<br>• महीने में 2 से ज़्यादा short leave = <b>½ CL</b>।<br>• छूटी class cover करनी होगी, नहीं तो short leave approve नहीं।<br>• Biometric punch (आना-जाना) ज़रूरी।' },

  { id: 'timing', n: ['timing', 'office time', 'late', 'samay'], k: ['late', 'der', 'देर', 'time', '8:30', '4:30', 'punch', 'biometric', 'लेट', 'समय'],
    q: ['office timing kya hai', 'late kab mana jata hai', '9:30 ke baad aane par kya hota hai', 'jaldi jane par kya hota hai'],
    a: '<b>Timing (Ordinance):</b><br>आना: 8:30 तक = on time · 8:30–8:45 = present पर late (HOD/Head monitor) · 8:45–9:30 = short leave · 9:30 के बाद = <b>½ CL</b><br>जाना: 4:30 या बाद = ठीक · 3:30–4:30 = short leave · 3:30 से पहले = <b>½ CL</b><br>Biometric punch ज़रूरी; Head timings बदल सकते हैं।' },

  { id: 'halfday', for: 'FS', n: ['half day', 'आधा दिन', 'half cl'], k: ['half', '4 hour'],
    q: ['half day kaise le', 'half day ke liye kitne ghante rukna hai'],
    a: '<b>Half day (½ CL):</b> urgent स्थिति में। ½ दिन present गिने जाने के लिए campus में कम से कम <b>4 घंटे</b>। Duties पहले arrange करें; faculty उस दिन के theory lectures लें। 9:30 के बाद आना या 3:30 से पहले जाना भी ½ CL है। App: CL चुनें → Half day।' },

  { id: 'eol', n: ['extraordinary leave', 'eol', 'extra ordinary leave'], k: ['extraordinary', 'marriage', 'shaadi', 'death', 'phd defence'],
    q: ['shaadi ke liye leave', 'eol kya hai', 'phd defence ke liye leave'],
    a: '<b>Extraordinary Leave (EOL):</b> Chairman, Governing Body द्वारा VC की सिफ़ारिश पर — वेतन सहित या बिना। जैसे PhD defence, विवाह, मृत्यु संस्कार या सक्षम अधिकारी द्वारा स्वीकृत अन्य कारण।' },

  { id: 'procedure', n: ['leave procedure', 'leave kaise le', 'application process'], k: ['procedure', 'process', 'form', 'advance', 'pehle', 'consent', 'handover'],
    q: ['leave lene ki process kya hai', 'leave ka form kab tak dena hai', 'kitne din pehle apply kare', 'class adjustment kaise kare'],
    a: '<b>Leave की प्रक्रिया:</b><br>(a) पहले HOD की स्वीकृति; काम किसी साथी को सौंपें और उसकी लिखित सहमति HOD को दें; HOD की सिफ़ारिश वाला form VC तक <b>कम से कम 1 दिन पहले</b> पहुँचे।<br>(b) HOD / academic coordinator classes होना सुनिश्चित करें।<br>(d) EL: HOD की सिफ़ारिश पर VC, पूर्व स्वीकृति से।<br>App में: 📝 Apply Leave → HOD → Dean।' },

  { id: 'unplanned', n: ['unplanned leave', 'achanak chhutti', 'emergency leave', 'medical leave'], k: ['unplanned', 'achanak', 'emergency', 'medical', 'bimar', 'phone', 'baad me'],
    q: ['achanak chhutti leni pade to kya kare', 'phone par leave chalegi kya', 'bimar hone par leave baad me', 'medical leave kaise le'],
    a: '<b>अचानक (unplanned) leave:</b> phone पर सूचना leave नहीं मानी जाती। अपनी classes arrange करें, फिर <b>join करने के दिन</b> leave form कारण सहित HOD के माध्यम से VC को दें; ऐसा न करना अनुशासनहीनता है।<br>App: Emergency / Medical leave लौटने के <b>7 दिन</b> के अंदर दर्ज कर सकते हैं (Ordinance में अलग medical leave quota नहीं है)। बाकी छूटी leave HR की अनुमति (missed leave link) से।' },

  { id: 'quota', n: ['leave quota', 'balance kab katta', 'leave balance', 'kota'], k: ['quota', 'kota', 'deduct', 'katna', 'wapas', 'reject', 'approve', 'notification'],
    q: ['leave approve hone par balance kab katta hai', 'reject hone par leave wapas milti hai kya', 'pending leave ka balance', 'cancel karne par leave wapas', 'notification kab aata hai'],
    a: '<b>Quota कैसे जुड़ता / कटता है (app में अपने-आप):</b><br>• Apply करते ही दिन <b>reserved</b> (pending) — दोबारा इस्तेमाल नहीं हो सकते।<br>• <b>Final approval</b> (आख़िरी authority) पर दिन quota से <b>कटते</b> हैं।<br>• <b>Reject</b> या <b>Cancel</b> पर कुछ नहीं कटता — reserved दिन <b>वापस</b>।<br>• OD, Out of Station, Emergency/Medical जैसी leave से quota नहीं कटता।<br><b>Notifications:</b> submit पर आपको; हर step पर आपको + अगले approver को; final decision पर आपको + पहले वाले approver (HOD) को; cancel पर approver को; missed leave भरने पर HR को।' },

  { id: 'punch', n: ['single punch', 'ek punch', 'missing punch', 'missed leave'], k: ['punch', 'entry', 'exit', 'biometric', 'missed', 'chhooti', 'notify'],
    q: ['ek hi punch laga to kya hoga', 'entry ya exit punch bhool gaya', 'single punch ki request kaise kare', 'chhooti leave kaise bhare', 'hod missed leave request kaise bheje'],
    a: '<b>Single punch (सिर्फ़ entry या सिर्फ़ exit):</b> अपने-आप CL <b>नहीं</b> कटती — फ़ैसला Dean का।<br>• आप: Dashboard पर "Explain to HOD" → कारण लिखें → HOD support / not support करके Dean को भेजते हैं।<br>• HOD भी सीधे कारण के साथ Dean को भेज सकते हैं।<br>• Dean: <b>Accept</b> = कोई CL नहीं; <b>Reject</b> = CL कटती है। बिना कारण वाले दिनों पर Dean सीधे CL बना सकते हैं।<br>हर step पर आपको, HOD को और Dean को notification।<br><b>छूटी leave (न punch, न leave):</b> HR / HOD / Dean notify करते हैं → "अभी भरें" link (7 दिन) → HOD → Dean।' },

  { id: 'process', n: ['leave process', 'poora process', 'leave kaise apply', 'steps'], k: ['process', 'steps', 'step', 'tarika', 'प्रक्रिया', 'chalaye', 'chalana', 'आवेदन', 'तरीका'],
    q: ['leave ka poora process kya hai', 'leave kaise apply kare step by step', 'apply ke baad kya hota hai', 'meri leave kahan tak pahunchi', 'app kaise chalaye'],
    a: '<b>Leave का पूरा process (app में):</b><br>1️⃣ 📝 <b>Apply Leave</b> → type, dates, reason → Submit (उसी दिन या पहले)। आपको "submitted" notification।<br>2️⃣ <b>HOD</b> approve/reject करते हैं → आपको notification; approve हुई तो <b>Dean</b> के पास।<br>3️⃣ <b>Dean</b> final decision → आपको और HOD को notification; quota में दिन कटते हैं (reject पर वापस)।<br>4️⃣ 📄 <b>My Leaves</b> में status; pending हो तो Cancel; approved हो तो Print form।<br>• जिस department में HOD नहीं, वहाँ leave सीधे Dean को।<br>• HOD / Dean / VC की अपनी leave ऊपर की authority को जाती है।' },

  { id: 'types', n: ['leave types', 'kaun kaun si leave', 'sabhi leave'], k: ['types', 'prakar', 'प्रकार', 'kaunsi'],
    q: ['mujhe kaun kaun si leave milti hai', 'leave kitne prakar ki hai', 'meri category ki leave'],
    a: 'TYPES' }, // filled by assistant.js for the user's category
]

// Templates that turn every topic name into many questions (Hinglish / Hindi / English)
const TEMPLATES = [
  '{n} kya hai', '{n} ka rule', '{n} ke niyam', '{n} kitni milti hai', '{n} kaise le', '{n} kaise apply kare',
  '{n} kab milti hai', '{n} ki sharten', '{n} kitne din', '{n} kaun deta hai', 'what is {n}', '{n} rules',
  'how to apply {n}', '{n} eligibility', '{n} क्या है', '{n} के नियम', '{n} कितनी मिलती है', '{n} कैसे लें',
]

// Every sample question of every topic: [{ q, id }]  (about a thousand)
export function questionBank(entries) {
  const out = []
  const seen = new Set()
  function push(q, id) {
    const key = q.toLowerCase()
    if (seen.has(key)) return
    seen.add(key)
    out.push({ q: q, id: id })
  }
  for (const e of entries) {
    for (const q of e.q || []) push(q, e.id)
    for (const name of e.n || []) for (const t of TEMPLATES) push(t.replace('{n}', name), e.id)
  }
  return out
}
