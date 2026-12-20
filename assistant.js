// ==========================================================
// UU LEAVE ASSISTANT (built-in, free, no outside AI service)
// - Dean / Admin: questions about the whole app data
// - HOD / VC / HR: what their login is allowed to see
// - Employee: only his / her own data + how to use the app
// The database rules (Supabase) also block other people's data.
// ==========================================================
import { createClient } from '@supabase/supabase-js'
// leave rules come from the main app (src/main.jsx puts them on window.UU_RULES)
while (!window.UU_RULES) await new Promise((r) => setTimeout(r, 200))
const { computeBalances, DEFAULT_SETTINGS: DEFAULTS, LEAVE_TYPES: TYPES } = window.UU_RULES
// leave rules (Ordinance 2026) + question bank — same ?v= as this file, so the browser never mixes old and new
const VER = new URL(import.meta.url).searchParams.get('v') || ''
const { RULES_KB, questionBank } = await import('./assistant-kb.js?v=' + VER)
// English answers (the assistant replies in English unless the question is typed in Hindi)
const { EN, EN_GUIDE, EN_ROLES, EN_TYPES } = await import('./assistant-en.js?v=' + VER)
let HI = false // true when the current question contains Hindi (Devanagari) letters
const T = (hi, en) => (HI ? hi : en)

const CFG = window.UU_CONFIG.supabase
const sb = createClient(CFG.url, CFG.anonKey, { auth: { storageKey: 'uu-supabase-auth' } })
let me = null
let role = ''
let cache = {}

// ---------- data ----------
async function list(col, field, value) {
  const key = col + '|' + (field || '') + '|' + (value || '')
  if (cache[key]) return cache[key]
  const out = []
  for (let from = 0; ; from += 1000) {
    let q = sb.from('docs').select('data').eq('col', col)
    if (field) q = q.eq('data->>' + field, String(value))
    const r = await q.range(from, from + 999)
    if (r.error) throw new Error(r.error.message)
    for (const row of r.data) out.push(row.data)
    if (r.data.length < 1000) break
  }
  cache[key] = out
  return out
}
async function settings() {
  const r = await sb.from('docs').select('data').eq('col', 'settings').eq('id', 'main').maybeSingle()
  const s = (r.data && r.data.data) || {}
  return { ...DEFAULTS, ...s, timing: { ...DEFAULTS.timing, ...(s.timing || {}) }, quotas: { ...DEFAULTS.quotas, ...(s.quotas || {}) }, teachingPeriods: s.teachingPeriods || DEFAULTS.teachingPeriods }
}
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const isAdmin = () => role === 'dean' || role === 'admin' || role === 'vc' // Dean & VC: full authority
const seesOthers = () => isAdmin() || role === 'hod' || role === 'vc' || role === 'hr'
const MONTHS = [['jan', 'जनवरी'], ['feb', 'फरवरी'], ['mar', 'मार्च'], ['apr', 'अप्रैल'], ['may', 'मई'], ['jun', 'जून'], ['jul', 'जुलाई'], ['aug', 'अगस्त'], ['sep', 'सितंबर'], ['oct', 'अक्टूबर'], ['nov', 'नवंबर'], ['dec', 'दिसंबर']]

function pickMonth(q) {
  const y = new Date().getFullYear()
  for (let i = 0; i < 12; i++) {
    if (q.includes(MONTHS[i][0]) || q.includes(MONTHS[i][1])) {
      const yy = i + 1 > new Date().getMonth() + 1 ? y - 1 : y
      return yy + '-' + String(i + 1).padStart(2, '0')
    }
  }
  return null
}
async function attendanceOf(empId, q) {
  const all = await list('attendance', 'empId', empId)
  let month = pickMonth(q) || today().slice(0, 7)
  let rows = all.filter((a) => a.month === month)
  if (!rows.length && !pickMonth(q) && all.length) {
    month = all.map((a) => a.month).sort().pop()
    rows = all.filter((a) => a.month === month)
  }
  const n = (k, v) => rows.filter((a) => a[k] === v).length
  return { month, days: rows.length, late: n('arrival', 'late'), sl: n('arrival', 'sl') + n('departure', 'sl'), half: n('arrival', 'halfcl') + n('departure', 'halfcl') }
}
async function balancesOf(emp) {
  const [lv, cr, st, hol] = await Promise.all([list('leaves', 'empId', emp.id), list('credits'), settings(), list('holidays')])
  const b = computeBalances(emp, lv, cr, st, hol)
  const lines = []
  for (const k of Object.keys(b)) {
    const x = b[k]
    if (!x || typeof x !== 'object' || !('balance' in x)) continue
    if (!x.entitled && !x.used && !x.pending) continue
    lines.push('<b>' + esc((TYPES[k] && TYPES[k].name) || k) + '</b>: ' + T('बाकी ', 'balance ') + x.balance + ' (' + T('मिली ', 'entitled ') + x.entitled + ', ' + T('ली ', 'used ') + x.used + (x.pending ? ', pending ' + x.pending : '') + ')')
  }
  return lines.length ? lines.join('<br>') : T('अभी कोई leave balance नहीं मिला।', 'No leave balance found.')
}
async function recentLeaves(empId, n) {
  const lv = (await list('leaves', 'empId', empId)).filter((l) => l.source !== 'opening')
  lv.sort((a, b) => String(b.from).localeCompare(String(a.from)))
  if (!lv.length) return T('कोई leave application नहीं।', 'No leave applications.')
  return lv.slice(0, n).map((l) => esc((TYPES[l.type] && TYPES[l.type].short) || l.type) + ' ' + esc(l.from) + (l.to && l.to !== l.from ? ' → ' + esc(l.to) : '') + ' — <b>' + esc(l.status) + '</b>').join('<br>')
}
async function personCard(e, q) {
  const a = await attendanceOf(e.id, q)
  let h = '<b>' + esc(e.name) + '</b> — ' + esc(e.designation || '') + ', ' + esc(e.department || '')
  if (seesOthers() && e.id !== me.id && e.phone) h += '<br>📞 ' + esc(e.phone)
  h += '<br><br><u>Leave balance</u><br>' + (await balancesOf(e))
  h += '<br><br><u>Attendance ' + esc(a.month) + '</u><br>' + T('दिन: ', 'Days: ') + a.days + ', Late: ' + a.late + ', Short leave: ' + a.sl + ', ½ CL: ' + a.half
  h += '<br><br><u>' + T('हाल की leaves', 'Recent leaves') + '</u><br>' + (await recentLeaves(e.id, 5))
  return h
}
function findPerson(q, emps) {
  const words = q.split(/[^a-z\u0900-\u097f]+/).filter((w) => w.length > 2 && !STOP.has(w))
  let best = null, score = 0
  for (const e of emps) {
    const parts = String(e.name || '').toLowerCase().replace(/\b(dr|mr|mrs|ms|miss|prof|er|smt|shri)\b\.?/g, ' ').split(/[^a-z]+/).filter((p) => p.length > 2)
    const s = parts.filter((p) => words.includes(p)).length
    if (s < Math.min(2, parts.length)) continue // need first + last name (one word only for one-word names)
    if (s > score || (s === score && s > 0 && best && parts.length < best.parts)) { best = { e, parts: parts.length }; score = s }
  }
  return score ? best.e : null
}
const STOP = new Set(['leave', 'leaves', 'kitni', 'kitne', 'balance', 'attendance', 'ki', 'ka', 'ke', 'hai', 'kya', 'show', 'detail', 'details', 'data', 'mera', 'meri', 'mere', 'month', 'this', 'today', 'aaj', 'late', 'pending', 'staff', 'employee', 'employees', 'department', 'dept', 'about', 'batao', 'bataiye', 'dikhao', 'how', 'many', 'total', 'record', 'the', 'and', 'for', 'list', 'kaun', 'who', 'november', 'december', 'october'])

// ---------- how to use the app ----------
const HELP = [
  [/apply|lagan|kaise le|leave kaise|chhutti kaise|आवेदन/, '<b>Leave apply:</b> Menu → <b>📝 Apply Leave</b> → leave type, dates, reason भरें → Submit। Status <b>📄 My Leaves</b> में दिखेगा। Approve होने पर वहीं से form print कर सकते हैं।'],
  [/cancel|wapas|withdraw|रद्द/, '<b>Leave cancel:</b> <b>📄 My Leaves</b> खोलें → pending leave पर <b>Cancel</b> दबाएँ। Approve हो चुकी leave के लिए Dean office से बात करें।'],
  [/forgot|bhool|भूल/, '<b>Password भूल गए:</b> Login page पर <b>Forgot password?</b> (सिर्फ़ असली email वालों के लिए) या Dean office से नया password लें।'],
  [/password|पासवर्ड/, '<b>Password बदलें:</b> Menu → <b>👤 My Profile</b> → Change password। पहली login पर app खुद बदलवाता है।'],
  [/short leave|sl rule|timing|time|samay|late|der|देर|समय/, '<b>Timing (Ordinance 2026):</b> 8:30 तक on time; 8:30–8:45 late; 8:45–9:30 short leave; 9:30 के बाद ½ CL। जाना: 4:30 के बाद ठीक; 3:30–4:30 short leave; 3:30 से पहले ½ CL। Short leave: 1 घंटा महीने में 2 बार या 2 घंटे 1 बार; तीसरी पर ½ CL। Biometric punch ज़रूरी।'],
  [/\bcl\b|casual|rule|niyam|नियम|ordinance/, '<b>मुख्य नियम:</b> CL 8/साल (teaching period में महीने में 1); Vacation 25 दिन; Special 10; Study 7 (3+ साल सेवा); Comp-Off 3 महीने में लें; application VC तक 1 दिन पहले पहुँचे। पूरा: uniteduniversity.edu.in → Ordinances।'],
  [/print|form|pdf/, '<b>Form print:</b> <b>📄 My Leaves</b> → leave खोलें → <b>Print</b>। Teaching / NTS / Hostel / Short Leave / CO / Out of Station सभी forms बने हुए हैं।'],
  [/calendar|holiday|छुट्टियाँ|त्योहार/, '<b>Holidays:</b> Menu → <b>📅 Calendar</b> में university calendar और holidays।'],
  [/approv|मंज़ूर|swikrit/, '<b>Approvals:</b> HOD / Dean / VC के लिए Menu → <b>✅ Approvals</b> → leave खोलें → Approve / Reject। Employee की leave HOD → Dean के क्रम में जाती है।'],
]
const ADMIN_HELP = [
  [/demo/, '<b>Demo mode (सिर्फ़ Dean):</b> ⚙️ Rules & Settings → ▶ Start demo mode। Stop दबाते ही सारा data बिल्कुल पहले जैसा।'],
  [/import|upload|attendance dal|excel/, '<b>Attendance import:</b> Menu → <b>📥 Import Data</b> → Attendance → file चुनें → Import।'],
  [/add employee|naya employee|new employee|जोड़/, '<b>नया employee:</b> 👥 Employees → Add, फिर 🔑 Passwords से login/password बनाएँ।'],
]

// ---------- knowledge base (app + rules), searched by keyword score ----------
// k: keywords (Hinglish/Hindi/English). Multi-word phrase = 2 points, word = 1.
const APP_KB = [
 {k:['app kya hai','about app','is app','ye app','uu leave','overview','features','kya kya hai'],a:'<b>UU Leave</b> — United University, Prayagraj का online Leave Management System। इसमें: leave apply/approve, balance auto-calculate, attendance (biometric import), late/short leave tracking, holidays/calendar, timetables, reports, leave forms print, notifications और audit log।'},
 {k:['login','sign in','log in','id kya','login id','लॉगिन'],a:'<b>Login:</b> Dean और VC dropdown से चुनकर सिर्फ़ password डालें। बाकी सभी (HR सहित) अपनी Login ID (ज़्यादातर mobile number) + password डालें। पहली login पर password बदलना ज़रूरी है।'},
 {k:['menu','sidebar','options','पेज','pages','screen'],a:'<b>Menu:</b> 🏠 Dashboard, 📝 Apply Leave, 📄 My Leaves, 🔔 Notifications, 📅 Calendar, ⏱️ My Attendance, 👤 My Profile (सबके लिए)। ✅ Approvals (HOD/Dean/VC), 📊 Reports (approvers/HR), 📚 Time Tables। सिर्फ़ Dean: 👥 Employees, 🔑 Passwords, 🕘 Attendance Entry, 🏛️ Load University Data, 📥 Import Data, 🎓 Academic Calendar (edit), ⚙️ Rules & Settings, 🧾 Audit Log।'},
 {k:['dashboard','home','डैशबोर्ड'],a:'<b>🏠 Dashboard:</b> employee को अपना balance, हाल की leaves, attendance summary। Dean को पूरी university: आज छुट्टी पर कौन, pending approvals, department cards, late/absent alerts।'},
 {k:['admin','dean ka role','dean kya','admin role','admin ka kaam','full authority','authority'],a:'<b>Admin = Dean (Dr. Chetan Vyas)</b> — पूरी authority:<br>• 👥 Employees: जोड़ना/बदलना/inactive करना, role व HOD set करना<br>• 🔑 Passwords: login ID/password बनाना या reset<br>• 🕘 Attendance Entry व 📥 Import Data (Excel)<br>• ✅ Leave final approve/reject/override<br>• ⚙️ Rules & Settings: quotas, timing, teaching periods, demo mode<br>• 🎓 Academic Calendar/holidays edit<br>• 📊 Reports, 🧾 Audit Log, form print'},
 {k:['vc','vice chancellor','कुलपति'],a:'<b>VC (Dr. Anand Mohan Agarwal):</b> सभी leaves/reports देख सकते हैं; जो leave chain में VC तक जाती है उसे approve/reject करते हैं (जैसे लंबी leave, HOD/Dean की अपनी leave)।'},
 {k:['hr','human resource','एचआर'],a:'<b>HR (Mr. Mohd Asif Aziz):</b> सभी employees का data, attendance और 📊 Reports देखना; extra leave credit का record। Approve का अधिकार नहीं (जब तक chain में न हो)।'},
 {k:['hod','head of department','विभागाध्यक्ष'],a:'<b>HOD:</b> अपने department के employees की leave पहले approve/reject करते हैं (✅ Approvals), उनका data व timetable देखते हैं।'},
 {k:['flow','chain','process','kaise jati','approval kaise','kram','क्रम','प्रक्रिया'],a:'<b>Leave flow:</b> Employee apply → <b>HOD</b> approve → <b>Dean</b> final approve → (ज़रूरत हो तो) <b>VC</b>। HOD की अपनी leave सीधे Dean/VC को जाती है। हर step पर notification आता है; status 📄 My Leaves में।'},
 {r:'P',k:['approve kaise','reject','approvals','स्वीकृत','मंज़ूर','approve kare'],a:'<b>Approve/Reject:</b> ✅ Approvals खोलें → leave पर click → balance व attendance देखें → Approve या Reject (remark लिखें)। Dean किसी भी step पर override कर सकते हैं।'},
 {k:['apply','leave kaise le','apply kaise','आवेदन','chhutti kaise','new leave'],a:'<b>Leave apply:</b> 📝 Apply Leave → type चुनें → dates (CL में half-day option) → reason → Submit। App balance व नियम खुद check करता है; गलती हो तो वहीं error दिखता है।'},
 {k:['cancel','withdraw','wapas','रद्द'],a:'<b>Cancel:</b> 📄 My Leaves → pending leave → Cancel। Approved leave बदलवाने के लिए Dean office से बात करें।'},
 {k:['balance kaise','calculate','ganana','गणना','kaise banta'],a:'<b>Balance calculation:</b> entitled (quota/joining के हिसाब से) − approved − pending + HR credits। Dean ⚙️ Settings में quota बदलें तो सबका balance खुद update।'},
 {k:['attendance kaise','biometric','punch','attendance import','उपस्थिति'],a:'<b>Attendance:</b> biometric data Dean 📥 Import Data (Excel) या 🕘 Attendance Entry से डालते हैं। हर कोई ⏱️ My Attendance में अपनी देख सकता है।'},
 {r:'A',k:['import','excel','upload','data dalna','load data'],a:'<b>Import (Dean):</b> 📥 Import Data → Employees / Attendance / Leaves चुनें → Excel file → preview → Import। 🏛️ Load University Data से पूरा university data एक साथ।'},
 {r:'A',k:['add employee','new employee','naya employee','employee jode','जोड़ें'],a:'<b>नया employee (Dean):</b> 👥 Employees → Add → नाम, designation, department, category, role, mobile, joining date → Save। फिर 🔑 Passwords से login बनाएँ।'},
 {r:'A',k:['remove employee','inactive','delete employee','हटाना','resign'],a:'<b>Employee हटाना:</b> 👥 Employees → employee खोलें → Active बंद करें (data सुरक्षित रहता है, login बंद)।'},
 {r:'A',k:['role kaise','role change','hod banana','role बदल'],a:'<b>Role बदलना (Dean):</b> 👥 Employees → employee → Role (employee/HOD/HR/…) व department चुनें → Save।'},
 {r:'A',k:['passwords','reset password','password reset','login banaye'],a:'<b>🔑 Passwords (Dean):</b> किसी का login ID देखना, नया password set/reset करना। User पहली login पर खुद बदलेगा।'},
 {k:['password badle','change password','password','पासवर्ड'],a:'<b>Password बदलें:</b> 👤 My Profile → Change password। भूल गए तो Dean office से reset करवाएँ।'},
 {r:'A',k:['settings','rules settings','quota badle','नियम बदल'],a:'<b>⚙️ Rules & Settings (Dean):</b> सभी quotas (CL, EL, Vacation…), timing, short leave limits, teaching periods, demo mode। Save करते ही सब पर लागू।'},
 {r:'A',k:['demo','demo mode','trial'],a:'<b>Demo mode (Dean):</b> ⚙️ Rules & Settings → ▶ Start demo mode। Demo में बदलाव होंगे; ■ Stop दबाते ही data बिल्कुल पहले जैसा।'},
 {k:['holiday','calendar','academic calendar','त्योहार','कैलेंडर'],a:'<b>📅 Calendar:</b> holidays व academic calendar सब देख सकते हैं। Dean 🎓 Academic Calendar (edit) से जोड़ते/बदलते हैं। Exam जैसे entries छुट्टी नहीं गिने जाते।'},
 {k:['timetable','time table','टाइम टेबल'],a:'<b>📚 Time Table:</b> faculty अपना, HOD/Dean सबका timetable देख सकते हैं।'},
 {r:'V',k:['report','reports','रिपोर्ट'],a:'<b>📊 Reports:</b> department/employee-wise leave, balance, attendance, late reports — print/Excel। Approvers और HR के लिए।'},
 {k:['print','form','pdf','प्रिंट'],a:'<b>Form print:</b> 📄 My Leaves → leave → Print। Teaching / NTS / Hostel / Short Leave / CO / Out of Station forms बने हैं।'},
 {k:['notification','alert','सूचना'],a:'<b>🔔 Notifications:</b> leave apply/approve/reject होने पर आता है; menu में unread count।'},
 {r:'A',k:['audit','log','history','record kisne'],a:'<b>🧾 Audit Log (Dean):</b> किसने कब क्या बदला (approve, edit, import, settings) — पूरा record।'},
 {k:['profile','प्रोफाइल','details badle'],a:'<b>👤 My Profile:</b> अपनी details व password। नाम/department जैसी details Dean बदलते हैं।'},
 {k:['mobile','phone','android','app download'],a:'<b>Mobile:</b> यह website है — phone browser में खोलें; Chrome menu → "Add to Home screen" से app की तरह चलेगा।'},
 {k:['data safe','security','privacy','सुरक्षित','kaun dekh'],a:'<b>Security:</b> हर user सिर्फ़ अपने अधिकार का data देखता है (employee = अपना, HOD = department, Dean/VC/HR = सब)। Data Supabase (secure cloud) में।'},
]

// app-usage topics get an id / name so they also make sample questions
for (const e of APP_KB) { e.id = e.k[0]; e.n = [e.k[0]]; e.q = e.q || [] }
const KB = APP_KB.concat(RULES_KB)
const BANK = questionBank(KB) // ~1000 sample questions for suggestions + matching

// ---------- whose rules? ----------
// Normal faculty / staff see only the rules of their own category.
// Authorities (Dean, Admin, VC, HR, HOD) can read every rule.
function myCat() { return me.category === 'faculty' ? 'F' : me.category === 'hostel' ? 'H' : 'S' }
const CAT_NAME = { F: 'Faculty', S: 'Staff (Non-Teaching)', H: 'Hostel / Gate Staff' }
function authority() { return ['dean', 'admin', 'vc', 'hr', 'hod'].includes(role) }
function applicable(e) { return !e.for || authority() || e.for.includes(myCat()) }
function typesAnswer() {
  const L = {
    F: 'CL (8/साल), Short Leave, Vacation (25 दिन, slots), PL, Special (10), Study (7, 3+ साल), Maternity (महिला), Comp-Off, Duty Leave (OD), EOL',
    S: 'CL (8/साल), Short Leave, EL (12/साल, 1 साल बाद, 36 तक जमा), Comp-Off, Duty Leave (OD), EOL',
    H: 'CL (3/महीना, 30/साल), Short Leave, Comp-Off, Duty Leave (OD), EOL',
  }
  if (!HI) {
    if (authority()) return '<b>Leave types by category:</b><br>• <b>Faculty:</b> ' + EN_TYPES.F + '<br>• <b>Staff:</b> ' + EN_TYPES.S + '<br>• <b>Hostel / Gate:</b> ' + EN_TYPES.H
    return '<b>Leave available to you (' + CAT_NAME[myCat()] + '):</b> ' + EN_TYPES[myCat()] + '. Ask about any of them, e.g. "' + (myCat() === 'S' ? 'EL' : 'CL') + ' rule".'
  }
  if (authority()) return '<b>Leave types (category अनुसार):</b><br>• <b>Faculty:</b> ' + L.F + '<br>• <b>Staff:</b> ' + L.S + '<br>• <b>Hostel/Gate:</b> ' + L.H
  return '<b>आपकी category (' + CAT_NAME[myCat()] + ') की leaves:</b> ' + L[myCat()] + '। किसी का नाम लिखकर पूछें, जैसे "' + (myCat() === 'S' ? 'EL' : 'CL') + ' ka rule"।'
}
function words(t) { return t.toLowerCase().split(/[^a-z0-9\u0900-\u097f\/:.]+/).filter((w) => w.length > 1) }
// Score = keyword hits + how close the question is to a sample question of the topic
function kbScore(q) {
  const qw = words(q)
  const score = {}
  for (const e of KB) {
    let s = 0
    for (const k of e.k.concat(e.n || [])) {
      if (k.includes(' ')) { if (q.includes(k.toLowerCase())) s += 2 }
      else if (qw.includes(k.toLowerCase())) s += 1
    }
    score[e.id] = s
  }
  // best match with ONE sample question of each topic (counted once, not added up)
  const bestSim = {}
  for (const b of BANK) {
    const bw = words(b.q)
    const common = bw.filter((w) => qw.includes(w)).length
    if (!common) continue
    const sim = (2 * common) / (bw.length + qw.length) // 0..1
    if (sim >= 0.5 && sim > (bestSim[b.id] || 0)) bestSim[b.id] = sim
  }
  for (const id in bestSim) score[id] = (score[id] || 0) + bestSim[id] * 4
  const ranked = KB.filter((e) => score[e.id] > 0).sort((x, y) => score[y.id] - score[x.id])
  return { best: ranked[0] || null, score: ranked[0] ? score[ranked[0].id] : 0, more: ranked.slice(1, 3) }
}
// Sample questions that match what the user is typing (filtered by role / category)
function suggest(text, n) {
  const tw = words(text)
  if (!tw.length) return []
  const byId = Object.fromEntries(KB.map((e) => [e.id, e]))
  const out = []
  for (const b of BANK) {
    const e = byId[b.id]
    if (!e || !applicable(e) || !allowed(e)) continue
    const bl = b.q.toLowerCase()
    if (tw.every((w) => bl.includes(w))) out.push(b.q)
    if (out.length >= n) break
  }
  return out
}
function related(e, n) {
  return BANK.filter((b) => b.id === e.id).slice(0, n).map((b) => b.q)
}
const ROLE_NAME = { dean: 'Dean (Admin)', admin: 'Admin', vc: 'VC (full authority)', hr: 'HR', hod: 'HOD', employee: 'Faculty / Staff' }
function allowed(e) {
  if (!e.r) return true
  if (e.r === 'A') return isAdmin()
  if (e.r === 'P') return isAdmin() || role === 'hod' || role === 'vc'
  if (e.r === 'V') return seesOthers()
  return true
}
const GUIDE = {
  A: '<b>आपका role: Dean (Admin) — पूरी authority</b><br><b>रोज़ का काम:</b><br>1. 🏠 Dashboard: आज कौन छुट्टी पर, pending, late/absent alerts देखें<br>2. ✅ Approvals: leave खोलें → balance/attendance देखें → Approve/Reject (remark)<br>3. 🕘 Attendance Entry / 📥 Import Data: biometric Excel डालें<br><b>Setup/प्रबंधन:</b><br>4. 👥 Employees: add/edit, role, HOD, department, inactive<br>5. 🔑 Passwords: login ID/password बनाना/reset<br>6. ⚙️ Rules & Settings: quotas, timing, teaching periods, demo mode<br>7. 🎓 Academic Calendar: holidays जोड़ें<br>8. 📊 Reports + 🧾 Audit Log: रिपोर्ट/print और हर बदलाव का record<br>मुझसे पूछें: "aaj kaun chhutti par", "pending leaves", "late list", "&lt;नाम&gt; ka balance", "employees count"।',
  vc: '<b>आपका role: VC — leave का पूरा अधिकार</b><br>1. ✅ Approvals: किसी भी stage की leave Approve/Reject, और फ़ैसला बदलना (override)<br>2. 📊 Reports: सभी departments की leave/attendance<br>3. 📅 Calendar, 🔔 Notifications<br>4. अपनी leave: 📝 Apply Leave<br>मुझसे पूछें: "aaj kaun chhutti par", "pending leaves", "&lt;नाम&gt; ka balance"।',
  hr: '<b>आपका role: HR</b><br>1. 📊 Reports: सभी employees की leave, balance, attendance, late — print/Excel<br>2. मुझसे किसी employee का data पूछें: "&lt;नाम&gt; ka balance", "late list"<br>3. अपनी leave: 📝 Apply Leave → 📄 My Leaves<br>Employee/password/settings बदलना Dean करते हैं।',
  hod: '<b>आपका role: HOD</b><br>1. ✅ Approvals: department की leave पहले आप approve/reject करें (फिर Dean तक जाती है)<br>2. 📊 Reports व 📚 Time Tables: अपने department के<br>3. मुझसे department के किसी व्यक्ति का data पूछें<br>4. अपनी leave: 📝 Apply Leave (सीधे Dean/VC को जाती है)',
  E: '<b>आपका role: Faculty / Staff — app कैसे चलाएँ (step by step)</b><br><b>1. Leave apply:</b> 📝 Apply Leave → leave type → dates (CL में half day) → reason → (faculty: class adjustment) → Submit। उसी दिन या पहले apply करें।<br><b>2. आगे क्या होता है:</b> आप → <b>HOD</b> → <b>Dean</b> (final)। हर step पर आपको 🔔 notification आता है।<br><b>3. Quota:</b> apply पर दिन reserved; final approval पर कटते हैं; reject/cancel पर वापस।<br><b>4. Status / cancel / print:</b> 📄 My Leaves — pending leave cancel करें, approved का form print करें।<br><b>5. Attendance:</b> ⏱️ My Attendance — late, short leave, ½ CL देखें।<br><b>6. छूटी leave:</b> ऊपर "Apply now" banner आए तो 7 दिन में भरें।<br><b>7. Single punch:</b> Dashboard पर "Explain to HOD" से कारण भेजें — फ़ैसला Dean करेंगे।<br><b>8. Vacation (faculty):</b> 🏖️ Vacation Slots से slot चुनें।<br><b>9. Password:</b> 👤 My Profile।<br>पूछें: "mera balance", "meri attendance", "CL ka rule", "late rule", "comp off kaise"।',
}
function guide() {
  if (!HI) return isAdmin() ? EN_GUIDE.A : EN_GUIDE[role] || EN_GUIDE.E
  return isAdmin() ? GUIDE.A : GUIDE[role] || GUIDE.E
}
function kbAnswer(r) {
  if (r.best.id === 'types') return typesAnswer()
  if (!applicable(r.best)) {
    const forName = r.best.for.split('').map((c) => CAT_NAME[c]).join(' / ')
    if (!HI) return 'ℹ️ This rule applies only to <b>' + forName + '</b> — it does not apply to your category (' + CAT_NAME[myCat()] + ').<br><br>' + typesAnswer()
    return 'ℹ️ यह नियम सिर्फ़ <b>' + forName + '</b> के लिए है — आपकी category (' + CAT_NAME[myCat()] + ') पर लागू नहीं होता।<br><br>' + typesAnswer()
  }
  let out = (!HI && EN[r.best.id]) || r.best.a
  if (!allowed(r.best)) out = (HI ? '⚠️ आपके role (' + (ROLE_NAME[role] || 'Faculty / Staff') + ') में यह option नहीं है — यह काम ' + (r.best.r === 'A' ? 'Dean' : 'HOD/Dean/VC') + ' करते हैं। जानकारी के लिए:<br>' + out : '⚠️ This option is not available for your role (' + (ROLE_NAME[role] || 'Faculty / Staff') + ') — it is done by ' + (r.best.r === 'A' ? 'the Dean / VC' : 'the HOD / Dean / VC') + '. For information:<br>' + out)
  r.more = r.more.filter((e) => allowed(e) && applicable(e))
  if (r.more.length) out += '<br><br><small>' + T('यह भी: ', 'See also: ') + r.more.map((e) => esc((e.n || e.k)[0])).join(' · ') + '</small>'
  return out
}

// ---------- answer ----------
async function answer(raw) {
  HI = /[\u0900-\u097F]/.test(raw)
  const q = raw.toLowerCase().trim()
  if (/(kisne|kis ne|who|किसने).*(bana|develop|made|create|बनाया)|developer|developed by|banaya kisne/.test(q)) return T('ये app <b>United University, Prayagraj</b> ने develop किया है।', 'This app has been developed by <b>United University, Prayagraj</b>.')
  if (/(mera role|meri authority|main kya kar|mai kya kar|मैं क्या कर|मेरा role|guide|kaise chalaye|app kaise chala|poora process|full process|मेरे अधिकार|my role|what can i)/.test(q)) return guide()
  if (/who can do|(admin|dean|vc|hr|hod|employee|role|कौन क्या)[\s\S]*(kya kya|kya kar|kar sakt|what can|can do|power|adhikar|अधिकार|काम|कर सकत)/.test(q)) return HI ? '<b>कौन क्या कर सकता है:</b><br>• <b>Dean (Admin):</b> पूरा data देखना; employees जोड़ना/बदलना; passwords व login IDs; attendance/data import; Rules &amp; Settings; holidays/calendar; leave final approve/reject; reports व print; demo mode start/stop।<br>• <b>VC:</b> सभी leaves व reports देखना, ज़रूरी leaves approve करना।<br>• <b>HR:</b> सभी employees का data, attendance व reports देखना।<br>• <b>HOD:</b> अपने department की leaves approve/reject व उनका data देखना।<br>• <b>Employee:</b> leave apply/cancel, अपना balance, attendance, profile, password बदलना, form print।<br><br>अपने role की पूरी guide: <b>"mera role"</b> लिखें।' : EN_ROLES
  if (!q || /^(hi|hello|hii|namaste|नमस्ते|help|madad|मदद)\b/.test(q)) return intro()

  const K = kbScore(q)
  if ((K.score >= 2 || (K.score >= 1 && /(kaise|kya hai|kya hota|rule|niyam|नियम|कैसे|क्या|कितनी|कब|मिलती|how|what|when|kab|milti|milta|role|kaam|matlab|meaning)/.test(q))) && !/\b(mera|meri|my|mujhe|aaj|today|pending|list)\b/.test(q)) return kbAnswer(K)
  const emps = await list('employees')
  const other = findPerson(q, emps.filter((e) => e.id !== me.id))
  const aboutMe = /\b(my|mera|meri|mere|mujhe|main)\b|मेरा|मेरी|मेरे/.test(q)

  if (other && !aboutMe) {
    if (!seesOthers()) return T('माफ़ कीजिए, आप सिर्फ़ <b>अपना</b> data देख सकते हैं। (जैसे: "meri leave balance", "meri attendance")', 'Sorry, you can view only <b>your own</b> data (e.g. "my leave balance", "my attendance").')
    if (role === 'hod' && other.department !== me.department) return 'आप सिर्फ़ अपने department (' + esc(me.department) + ') के लोगों का data देख सकते हैं।'
    return personCard(other, q)
  }

  if (seesOthers()) {
    if (/(aaj|today|आज)/.test(q) && /(leave|chhutti|छुट्टी|absent|off)/.test(q)) {
      const t = today()
      const lv = (await list('leaves')).filter((l) => l.status === 'approved' && l.source !== 'opening' && l.from <= t && (l.to || l.from) >= t)
      return lv.length ? T('<b>आज leave पर (', '<b>On leave today (') + lv.length + '):</b><br>' + lv.map((l) => esc(l.empName) + ' — ' + esc(l.department) + ' (' + esc(l.type) + ')').join('<br>') : 'आज कोई approved leave नहीं है।'
    }
    if (/pending/.test(q)) {
      const lv = (await list('leaves')).filter((l) => l.status === 'pending')
      return lv.length ? '<b>Pending leaves (' + lv.length + '):</b><br>' + lv.slice(0, 25).map((l) => esc(l.empName) + ' — ' + esc(l.type) + ' ' + esc(l.from) + ' (अगला: ' + esc((l.chain || [])[l.step || 0] || '') + ')').join('<br>') : 'कोई pending leave नहीं।'
    }
    if (/late/.test(q) && /(list|kaun|sabse|top|who|कौन|सबसे)/.test(q)) {
      const att = await list('attendance')
      let month = pickMonth(q) || today().slice(0, 7)
      if (!att.some((a) => a.month === month)) month = att.map((a) => a.month).sort().pop()
      const cnt = {}
      for (const a of att) if (a.month === month && a.arrival === 'late') cnt[a.empId] = (cnt[a.empId] || 0) + 1
      const byId = Object.fromEntries(emps.map((e) => [e.id, e]))
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 15)
      return top.length ? T('<b>सबसे ज़्यादा late (', '<b>Most late arrivals (') + esc(month) + '):</b><br>' + top.map(([id, n]) => esc((byId[id] || {}).name || id) + ' — ' + n).join('<br>') : 'इस महीने कोई late record नहीं।'
    }
    if (/(kitne|how many|total|count|कितने|संख्या)/.test(q) && /(employee|staff|log|faculty|teacher|कर्मचारी)/.test(q)) {
      const active = emps.filter((e) => e.active !== false)
      const dep = [...new Set(active.map((e) => e.department))].find((d) => d && q.includes(d.toLowerCase()))
      if (dep) return '<b>' + esc(dep) + '</b> में ' + active.filter((e) => e.department === dep).length + ' employees।'
      const by = {}
      for (const e of active) by[e.department] = (by[e.department] || 0) + 1
      return T('<b>कुल employees: ', '<b>Total faculty &amp; staff: ') + active.length + '</b><br>' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([d, n]) => esc(d) + ': ' + n).join('<br>')
    }
    if (isAdmin() && HI) for (const [re, text] of ADMIN_HELP) if (re.test(q)) return text
  }

  if (/balance|bach|बच|baki|बाकी|remaining|kitni (cl|leave|chhutti)|कितनी/.test(q)) return T('<b>आपकी leave balance:</b><br>', '<b>Your leave balance:</b><br>') + (await balancesOf(me))
  if (/attendance|hajri|हाज़िरी|हाजिरी|punch|late|short leave kitni/.test(q) && !/rule|niyam|timing/.test(q)) {
    const a = await attendanceOf(me.id, q)
    return T('<b>आपकी attendance (', '<b>Your attendance (') + esc(a.month) + '):</b><br>' + T('दिन: ', 'Days: ') + a.days + ', Late: ' + a.late + ', Short leave: ' + a.sl + ', ½ CL: ' + a.half
  }
  if (/(my|meri|mera|मेरी).*(leave|application|chhutti)|status/.test(q) && !/category|kaun kaun|type|prakar|प्रकार/.test(q)) return T('<b>आपकी हाल की leaves:</b><br>', '<b>Your recent leaves:</b><br>') + (await recentLeaves(me.id, 8))
  if (/profile|detail|kaun hu|who am i/.test(q)) return personCard(me, q)
  if (K.score >= 1) return kbAnswer(K)
  if (HI) for (const [re, text] of HELP) if (re.test(q)) return text
  return T('ये सवाल मैं समझ नहीं पाया। ऐसे पूछें:<br>', 'Sorry, I did not understand that. You can ask:<br>') + examples()
}
function examples() {
  if (!HI) {
    const a = ['• my role / how to use the app', '• complete leave process', '• my leave balance', '• my attendance november', '• my leave status', '• how to apply for leave', '• CL rule', '• short leave rules']
    if (seesOthers()) a.push('• who is on leave today', '• pending leaves', '• late list november', '• how many employees', '• [name] details (e.g. Rahul Vyas)')
    a.push('• who can do what')
    return a.join('<br>')
  }
  const a = ['• meri leave balance', '• meri attendance november', '• meri leaves ka status', '• leave kaise apply kare', '• password kaise badle', '• short leave rules']
  if (seesOthers()) a.push('• aaj leave par kaun hai', '• pending leaves', '• november me sabse zyada late kaun', '• kitne employees hai', '• [नाम] की details (जैसे: Rahul Vyas)')
  if (isAdmin()) a.push('• demo mode kaise chalaye')
  a.push('• admin kya kya kar sakta hai'); a.unshift('• mera role / app kaise chalaye', '• leave ka poora process')
  return a.join('<br>')
}
function intro() {
  if (!HI) return 'Hello ' + esc(me.name) + '! I am the UU Leave Assistant. ' + (isAdmin() ? 'You can ask about the data of the whole University.' : seesOthers() ? 'You can ask about the data within your authority.' : 'You can ask about your own leave, attendance and how to use the app.') + ' (Type in Hindi for a Hindi reply.)<br><br>' + examples()
  return 'नमस्ते ' + esc(me.name) + '! मैं UU Leave Assistant हूँ। ' + (isAdmin() ? 'आप पूरे app का data पूछ सकते हैं।' : seesOthers() ? 'आप अपने अधिकार वाला data पूछ सकते हैं।' : 'आप अपना data और app चलाने के बारे में पूछ सकते हैं।') + '<br><br>' + examples()
}

// ---------- chat window ----------
function ui() {
  const css = document.createElement('style')
  css.textContent = '#uuai-b{position:fixed;right:16px;bottom:96px;touch-action:none;z-index:9999;width:56px;height:56px;border-radius:50%;border:0;background:#4f46e5;color:#fff;font-size:26px;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}#uuai-p{position:fixed;right:16px;bottom:160px;z-index:9999;width:min(380px,calc(100vw - 32px));height:min(520px,calc(100vh - 190px));background:#fff;color:#0f172a;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden;font:14px/1.45 system-ui,sans-serif}#uuai-p.o{display:flex}#uuai-h{background:#1e1b4b;color:#fff;padding:12px 14px;font-weight:600;display:flex;justify-content:space-between}#uuai-m{flex:1;overflow:auto;padding:12px;background:#f1f5f9}.uuai-q,.uuai-a{max-width:88%;padding:8px 11px;border-radius:12px;margin:6px 0;word-wrap:break-word}.uuai-q{background:#4f46e5;color:#fff;margin-left:auto}.uuai-a{background:#fff;border:1px solid #e2e8f0}#uuai-f{display:flex;gap:6px;padding:8px;border-top:1px solid #e2e8f0}#uuai-i{flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px}#uuai-s{border:0;background:#4f46e5;color:#fff;border-radius:10px;padding:0 14px;font-size:16px}'
  css.textContent += '#uuai-s{display:flex;flex-wrap:wrap;gap:4px;padding:4px 8px;max-height:84px;overflow:auto}.uuai-c{border:1px solid #c7d2fe;background:#eef2ff;color:#3730a3;border-radius:999px;padding:3px 9px;font-size:12px;cursor:pointer}.uuai-c:hover{background:#e0e7ff}'
  document.head.appendChild(css)
  const b = document.createElement('button')
  b.id = 'uuai-b'; b.title = 'UU Leave Assistant'; b.textContent = '💬'
  const p = document.createElement('div')
  p.id = 'uuai-p'
  p.innerHTML = '<div id="uuai-h"><span>🤖 UU Leave Assistant</span><span style="cursor:pointer" id="uuai-x">✕</span></div><div id="uuai-m"></div><div id="uuai-s"></div><form id="uuai-f"><input id="uuai-i" placeholder="सवाल लिखें…" autocomplete="off"><button id="uuai-s">➤</button></form>'
  document.body.append(b, p)
  const m = p.querySelector('#uuai-m')
  const add = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; m.appendChild(d); m.scrollTop = m.scrollHeight; return d }
  let started = false
  // ----- movable button: drag it anywhere; the place is remembered on this device -----
  try {
    const saved = JSON.parse(localStorage.getItem('uuai_pos') || 'null')
    if (saved) { b.style.right = saved.r + 'px'; b.style.bottom = saved.b + 'px' }
  } catch (e) { /* ignore */ }
  function placePanel() {
    // open the chat just above the button (inside the screen)
    const r = b.getBoundingClientRect()
    p.style.right = Math.max(8, Math.min(innerWidth - r.right, innerWidth - 300)) + 'px'
    p.style.bottom = Math.max(8, innerHeight - r.top + 8) + 'px'
    p.style.height = 'min(520px,' + Math.max(260, r.top - 24) + 'px)'
  }
  let drag = null
  b.addEventListener('pointerdown', (ev) => {
    drag = { x: ev.clientX, y: ev.clientY, r: parseFloat(getComputedStyle(b).right), b: parseFloat(getComputedStyle(b).bottom), moved: false }
    b.setPointerCapture(ev.pointerId)
  })
  b.addEventListener('pointermove', (ev) => {
    if (!drag) return
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y
    if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true
    if (!drag.moved) return
    b.style.right = Math.min(innerWidth - 64, Math.max(4, drag.r - dx)) + 'px'
    b.style.bottom = Math.min(innerHeight - 64, Math.max(70, drag.b - dy)) + 'px'
    if (p.classList.contains('o')) placePanel()
  })
  b.addEventListener('pointerup', () => {
    if (!drag) return
    const wasDrag = drag.moved
    drag = null
    if (wasDrag) {
      try { localStorage.setItem('uuai_pos', JSON.stringify({ r: parseFloat(b.style.right), b: parseFloat(b.style.bottom) })) } catch (e) { /* ignore */ }
      return
    }
    placePanel()
    p.classList.toggle('o')
    if (!started) { started = true; add('uuai-a', intro()) }
  })
  p.querySelector('#uuai-x').onclick = () => p.classList.remove('o')
  // ----- suggestions: questions that match what the user types -----
  const box = p.querySelector('#uuai-s')
  const input = p.querySelector('#uuai-i')
  function chips(list) {
    box.innerHTML = list.map((t) => '<button type="button" class="uuai-c">' + esc(t) + '</button>').join('')
  }
  box.onclick = (ev) => {
    const c = ev.target.closest('.uuai-c'); if (!c) return
    input.value = c.textContent
    p.querySelector('#uuai-f').requestSubmit()
  }
  input.oninput = () => chips(input.value.trim().length >= 2 ? suggest(input.value, 6) : [])
  p.querySelector('#uuai-f').onsubmit = async (ev) => {
    ev.preventDefault()
    const i = p.querySelector('#uuai-i'); const text = i.value.trim(); if (!text) return
    i.value = ''
    add('uuai-q', esc(text))
    const wait = add('uuai-a', '…')
    chips([])
    try {
      const ans = await answer(text)
      wait.innerHTML = (me && me.name ? '<b>' + esc(me.name) + (HI ? ' जी' : '') + ',</b> ' : '') + ans
      // 3 related questions after the answer
      const K = kbScore(text.toLowerCase())
      if (K.best && applicable(K.best) && allowed(K.best)) chips(related(K.best, 3).filter((t) => t.toLowerCase() !== text.toLowerCase()))
    } catch (e) { wait.textContent = 'Error: ' + e.message }
  }
  return b
}

// show the button only while someone is logged in
let button = null
async function check() {
  const s = (await sb.auth.getSession()).data.session
  const uid = s && s.user.id
  if (uid && (!me || me.id !== uid)) {
    const r = await sb.from('docs').select('data').eq('col', 'employees').eq('id', uid).maybeSingle()
    me = r.data && r.data.data
    role = (me && me.role) || ''
    cache = {}
  }
  if (!uid) { me = null; role = '' }
  if (me && !button) button = ui()
  if (button) { button.style.display = me ? '' : 'none'; if (!me) document.getElementById('uuai-p').classList.remove('o') }
}
check()
setInterval(check, 3000)
