/* ==========================================================
   APP SETTINGS — edit this ONE file after hosting. No rebuild needed.
   Data is in the free Supabase project "uu-leave" (Mumbai).
   fb-supabase.js connects the app to Supabase (database rules: supabase/setup.sql).
   ========================================================== */
window.UU_CONFIG = {
  backend: 'firebase',            // keep as is: the Firebase functions are served by fb-supabase.js
  firebase: { apiKey: 'supabase' },
  supabase: {
    url: 'https://vyzubimffxccbyhfbyrt.supabase.co',
    anonKey: 'sb_publishable_vbgr5HwcwUN8LULaDDovMA_4YF7j_bm',
  },
  // Login page: Dean / VC pick their name from the list and type only the password.
  // Everyone else (HR, HODs, employees) logs in with Login ID + password.
  logins: {
    dean: 'chetan@uniteduniversity.edu.in',
    vc: 'anand.agarwal@staff.uu-leave.app',
    hr: '',
  },
}

// DEMO MODE (only the Dean sees it): Start demo -> try anything; Stop demo -> all data goes
// back exactly to how it was before the demo (done by fb-supabase.js + the database).
// The old "Reset to original data" buttons are hidden, and the button names are made clear.
document.addEventListener('DOMContentLoaded', function () {
  function tidy() {
    document.querySelectorAll('button, a').forEach(function (el) {
      var t = el.textContent
      if (/Reset to original/i.test(t)) el.style.display = 'none'
      if (/Stop demo \(keep data\)/.test(t)) el.textContent = '■ Stop demo (data goes back to before the demo)'
      if (/reset to original data \/ stop demo/.test(t)) el.textContent = 'stop demo (Settings)'
    })
    document.querySelectorAll('p').forEach(function (p) {
      if (/^Original data = /.test(p.textContent)) p.textContent = 'Start demo: a copy of all data is saved. Stop demo: every change made during the demo is removed and the data is exactly as before.'
    })
  }
  new MutationObserver(tidy).observe(document.body, { childList: true, subtree: true })
})

// UU Leave Assistant (chat button, bottom-right): see assistant.js
;(function () { var s = document.createElement('script'); s.type = 'module'; s.src = './assistant.js'; document.body.appendChild(s) })()
