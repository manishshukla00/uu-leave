// ==========================================================
// UU LEAVE ASSISTANT (built-in, free, no outside AI service)
// - Dean / Admin: questions about the whole app data
// - HOD / VC / HR: what their login is allowed to see
// - Employee: only his / her own data + how to use the app
// The database rules (Supabase) also block other people's data.
// ==========================================================
import { createClient } from '@supabase/supabase-js'
import { c as computeBalances, D as DEFAULTS, L as TYPES } from './rules-DjFRqf-7.js'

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
const isAdmin = () => role === 'dean' || role === 'admin'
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
    lines.push('<b>' + esc((TYPES[k] && TYPES[k].name) || k) + '</b>: बाकी ' + x.balance + ' (मिली ' + x.entitled + ', ली ' + x.used + (x.pending ? ', pending ' + x.pending : '') + ')')
  }
  return lines.length ? lines.join('<br>') : 'अभी कोई leave balance नहीं मिला।'
}
async function recentLeaves(empId, n) {
  const lv = (await list('leaves', 'empId', empId)).filter((l) => l.source !== 'opening')
  lv.sort((a, b) => String(b.from).localeCompare(String(a.from)))
  if (!lv.length) return 'कोई leave application नहीं।'
  return lv.slice(0, n).map((l) => esc((TYPES[l.type] && TYPES[l.type].short) || l.type) + ' ' + esc(l.from) + (l.to && l.to !== l.from ? ' → ' + esc(l.to) : '') + ' — <b>' + esc(l.status) + '</b>').join('<br>')
}
async function personCard(e, q) {
  const a = await attendanceOf(e.id, q)
  let h = '<b>' + esc(e.name) + '</b> — ' + esc(e.designation || '') + ', ' + esc(e.department || '')
  if (seesOthers() && e.id !== me.id && e.phone) h += '<br>📞 ' + esc(e.phone)
  h += '<br><br><u>Leave balance</u><br>' + (await balancesOf(e))
  h += '<br><br><u>Attendance ' + esc(a.month) + '</u><br>दिन: ' + a.days + ', Late: ' + a.late + ', Short leave: ' + a.sl + ', ½ CL: ' + a.half
  h += '<br><br><u>हाल की leaves</u><br>' + (await recentLeaves(e.id, 5))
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

// ---------- answer ----------
async function answer(raw) {
  const q = raw.toLowerCase().trim()
  if (/(kisne|kis ne|who|किसने).*(bana|develop|made|create|बनाया)|developer|developed by|banaya kisne/.test(q)) return 'ये app <b>United University, Prayagraj</b> ने develop किया है।'
  if (!q || /^(hi|hello|hii|namaste|नमस्ते|help|madad|मदद)\b/.test(q)) return intro()

  const emps = await list('employees')
  const other = findPerson(q, emps.filter((e) => e.id !== me.id))
  const aboutMe = /\b(my|mera|meri|mere|mujhe|main)\b|मेरा|मेरी|मेरे/.test(q)

  if (other && !aboutMe) {
    if (!seesOthers()) return 'माफ़ कीजिए, आप सिर्फ़ <b>अपना</b> data देख सकते हैं। (जैसे: "meri leave balance", "meri attendance")'
    if (role === 'hod' && other.department !== me.department) return 'आप सिर्फ़ अपने department (' + esc(me.department) + ') के लोगों का data देख सकते हैं।'
    return personCard(other, q)
  }

  if (seesOthers()) {
    if (/(aaj|today|आज)/.test(q) && /(leave|chhutti|छुट्टी|absent|off)/.test(q)) {
      const t = today()
      const lv = (await list('leaves')).filter((l) => l.status === 'approved' && l.source !== 'opening' && l.from <= t && (l.to || l.from) >= t)
      return lv.length ? '<b>आज leave पर (' + lv.length + '):</b><br>' + lv.map((l) => esc(l.empName) + ' — ' + esc(l.department) + ' (' + esc(l.type) + ')').join('<br>') : 'आज कोई approved leave नहीं है।'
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
      return top.length ? '<b>सबसे ज़्यादा late (' + esc(month) + '):</b><br>' + top.map(([id, n]) => esc((byId[id] || {}).name || id) + ' — ' + n).join('<br>') : 'इस महीने कोई late record नहीं।'
    }
    if (/(kitne|how many|total|count|कितने|संख्या)/.test(q) && /(employee|staff|log|faculty|teacher|कर्मचारी)/.test(q)) {
      const active = emps.filter((e) => e.active !== false)
      const dep = [...new Set(active.map((e) => e.department))].find((d) => d && q.includes(d.toLowerCase()))
      if (dep) return '<b>' + esc(dep) + '</b> में ' + active.filter((e) => e.department === dep).length + ' employees।'
      const by = {}
      for (const e of active) by[e.department] = (by[e.department] || 0) + 1
      return '<b>कुल employees: ' + active.length + '</b><br>' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([d, n]) => esc(d) + ': ' + n).join('<br>')
    }
    if (isAdmin()) for (const [re, text] of ADMIN_HELP) if (re.test(q)) return text
  }

  if (/balance|bach|बच|baki|बाकी|remaining|kitni (cl|leave|chhutti)|कितनी/.test(q)) return '<b>आपकी leave balance:</b><br>' + (await balancesOf(me))
  if (/attendance|hajri|हाज़िरी|हाजिरी|punch|late|short leave kitni/.test(q) && !/rule|niyam|timing/.test(q)) {
    const a = await attendanceOf(me.id, q)
    return '<b>आपकी attendance (' + esc(a.month) + '):</b><br>दिन: ' + a.days + ', Late: ' + a.late + ', Short leave: ' + a.sl + ', ½ CL: ' + a.half
  }
  if (/(my|meri|mera|मेरी).*(leave|application|chhutti)|status/.test(q)) return '<b>आपकी हाल की leaves:</b><br>' + (await recentLeaves(me.id, 8))
  if (/profile|detail|kaun hu|who am i/.test(q)) return personCard(me, q)
  for (const [re, text] of HELP) if (re.test(q)) return text
  return 'ये सवाल मैं समझ नहीं पाया। ऐसे पूछें:<br>' + examples()
}
function examples() {
  const a = ['• meri leave balance', '• meri attendance november', '• meri leaves ka status', '• leave kaise apply kare', '• password kaise badle', '• short leave rules']
  if (seesOthers()) a.push('• aaj leave par kaun hai', '• pending leaves', '• november me sabse zyada late kaun', '• kitne employees hai', '• [नाम] की details (जैसे: Rahul Vyas)')
  if (isAdmin()) a.push('• demo mode kaise chalaye')
  return a.join('<br>')
}
function intro() {
  return 'नमस्ते ' + esc(me.name) + '! मैं UU Leave Assistant हूँ। ' + (isAdmin() ? 'आप पूरे app का data पूछ सकते हैं।' : seesOthers() ? 'आप अपने अधिकार वाला data पूछ सकते हैं।' : 'आप अपना data और app चलाने के बारे में पूछ सकते हैं।') + '<br><br>' + examples()
}

// ---------- chat window ----------
function ui() {
  const css = document.createElement('style')
  css.textContent = '#uuai-b{position:fixed;right:16px;bottom:16px;z-index:9999;width:56px;height:56px;border-radius:50%;border:0;background:#4f46e5;color:#fff;font-size:26px;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}#uuai-p{position:fixed;right:16px;bottom:84px;z-index:9999;width:min(380px,calc(100vw - 32px));height:min(540px,calc(100vh - 110px));background:#fff;color:#0f172a;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden;font:14px/1.45 system-ui,sans-serif}#uuai-p.o{display:flex}#uuai-h{background:#1e1b4b;color:#fff;padding:12px 14px;font-weight:600;display:flex;justify-content:space-between}#uuai-m{flex:1;overflow:auto;padding:12px;background:#f1f5f9}.uuai-q,.uuai-a{max-width:88%;padding:8px 11px;border-radius:12px;margin:6px 0;word-wrap:break-word}.uuai-q{background:#4f46e5;color:#fff;margin-left:auto}.uuai-a{background:#fff;border:1px solid #e2e8f0}#uuai-f{display:flex;gap:6px;padding:8px;border-top:1px solid #e2e8f0}#uuai-i{flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px}#uuai-s{border:0;background:#4f46e5;color:#fff;border-radius:10px;padding:0 14px;font-size:16px}'
  document.head.appendChild(css)
  const b = document.createElement('button')
  b.id = 'uuai-b'; b.title = 'UU Leave Assistant'; b.textContent = '💬'
  const p = document.createElement('div')
  p.id = 'uuai-p'
  p.innerHTML = '<div id="uuai-h"><span>🤖 UU Leave Assistant</span><span style="cursor:pointer" id="uuai-x">✕</span></div><div id="uuai-m"></div><form id="uuai-f"><input id="uuai-i" placeholder="सवाल लिखें…" autocomplete="off"><button id="uuai-s">➤</button></form>'
  document.body.append(b, p)
  const m = p.querySelector('#uuai-m')
  const add = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; m.appendChild(d); m.scrollTop = m.scrollHeight; return d }
  let started = false
  b.onclick = () => { p.classList.toggle('o'); if (!started) { started = true; add('uuai-a', intro()) } }
  p.querySelector('#uuai-x').onclick = () => p.classList.remove('o')
  p.querySelector('#uuai-f').onsubmit = async (ev) => {
    ev.preventDefault()
    const i = p.querySelector('#uuai-i'); const text = i.value.trim(); if (!text) return
    i.value = ''
    add('uuai-q', esc(text))
    const wait = add('uuai-a', '…')
    try { wait.innerHTML = await answer(text) } catch (e) { wait.textContent = 'Error: ' + e.message }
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
