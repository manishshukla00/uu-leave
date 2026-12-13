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
