/* ==========================================================
   APP SETTINGS — edit this ONE file after hosting. No rebuild needed.
   Open it in Notepad, change, save, refresh the browser.

   backend:
     'firebase' -> data online in Firebase (any static host: GitHub Pages,
                   Netlify, Vercel, Firebase Hosting, cPanel, IIS, Nginx...)
     'server'   -> data on the university's own server (node server/index.js).
                   The Node server sets this automatically, you don't need to edit.
     'demo'     -> data only in this browser (for testing / training)

   firebase: your Firebase project's web config
     (Firebase console -> Project settings -> Your apps -> SDK config)
   ========================================================== */
window.UU_CONFIG = {
  backend: 'firebase',
  firebase: {
    apiKey: 'AIzaSyDvNmaYnqvF8zMAyIkyA-90hIq8V0XBt-A',
    authDomain: 'uu-leave-management.firebaseapp.com',
    projectId: 'uu-leave-management',
    storageBucket: 'uu-leave-management.firebasestorage.app',
    messagingSenderId: '174902557818',
    appId: '1:174902557818:web:5efb01b22d2ee654104fc3',
  },
  // Login page: Dean / VC / HR pick their name from a list and type only the password.
  // Put their login emails here (leave '' to hide). Employees & HODs log in with their ID.
  logins: {
    dean: 'chetan@uniteduniversity.edu.in',
    vc: '',
    hr: '',
  },
}
