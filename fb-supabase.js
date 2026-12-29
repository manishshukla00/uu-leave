// ==========================================================
// TEST COPY ONLY: "Firebase on Supabase"
// The app talks to Firebase (firebase/app, firebase/auth, firebase/firestore/lite).
// This small file gives the SAME functions, but keeps the data in Supabase.
// test/index.html points the Firebase names to this file (import map),
// so the app code itself is exactly the live code.
// Database side: supabase/setup.sql (table "docs" + security rules).
// ==========================================================
import { createClient } from '@supabase/supabase-js'

const CFG = (window.UU_CONFIG && window.UU_CONFIG.supabase) || {}
const PAGE = 1000 // Supabase returns at most 1000 rows per request

function fail(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}
function dbFail(result) {
  if (result.error) throw new Error(result.error.message || String(result.error))
  return result.data
}

// ---------------- app ----------------
export function initializeApp(config, name) {
  const main = !name
  const client = createClient(CFG.url, CFG.anonKey, {
    auth: {
      persistSession: main,
      autoRefreshToken: main,
      storageKey: main ? 'uu-supabase-auth' : 'uu-supabase-' + name,
      flowType: 'pkce',          // Google login comes back with ?code=... (works with the #/ page addresses)
      detectSessionInUrl: main,
    },
  })
  // "Sign in with Google" button on the Login page calls this
  if (main) {
    window.uuGoogleLogin = function () {
      return client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
    }
  }
  return { name: name || '[DEFAULT]', client: client }
}
export async function deleteApp() {}

// ---------------- auth ----------------
const auths = new WeakMap()
// Google login: the Google account gets its own id; the database links it to the
// faculty / staff record with the same email (link_google_login) and we use THAT id.
const linkedIds = {}
function toUser(auth, user) {
  if (!user) return null
  return { uid: linkedIds[user.id] || user.id, email: user.email, _auth: auth }
}
async function linkLogin(client, user) {
  if (!user || linkedIds[user.id]) return
  const isGoogle = (user.app_metadata && user.app_metadata.provider === 'google') || (user.identities || []).some((i) => i.provider === 'google')
  if (!isGoogle) return
  const result = await client.rpc('link_google_login')
  if (result.data) linkedIds[user.id] = result.data
  // remove ?code=... from the address after Google login
  if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + (location.hash || '#/'))
}

export function getAuth(app) {
  if (auths.has(app)) return auths.get(app)
  const auth = { app: app, currentUser: null }
  auth._ready = app.client.auth.getSession().then(async function (result) {
    const user = result.data.session && result.data.session.user
    try { await linkLogin(app.client, user) } catch (e) { /* not linked */ }
    auth.currentUser = toUser(auth, user)
  })
  app.client.auth.onAuthStateChange(function (event, session) {
    auth.currentUser = toUser(auth, session && session.user)
  })
  auths.set(app, auth)
  return auth
}

export function onAuthStateChanged(auth, callback) {
  let active = true
  auth._ready.then(function () {
    if (active) callback(auth.currentUser)
  })
  return function () {
    active = false
  }
}

export async function signInWithEmailAndPassword(auth, email, password) {
  const result = await auth.app.client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: password })
  if (result.error) {
    const message = result.error.message || ''
    if (/rate limit|too many/i.test(message)) throw fail('auth/too-many-requests', message)
    throw fail('auth/invalid-credential', message)
  }
  auth.currentUser = toUser(auth, result.data.user)
  return { user: auth.currentUser }
}

export async function createUserWithEmailAndPassword(auth, email, password) {
  const result = await auth.app.client.auth.signUp({ email: email.trim().toLowerCase(), password: password })
  if (result.error) {
    const message = result.error.message || ''
    if (/already/i.test(message)) throw fail('auth/email-already-in-use', message)
    if (/rate limit|too many/i.test(message)) throw fail('auth/too-many-requests', message)
    throw fail('auth/error', message)
  }
  if (!result.data.session) throw fail('auth/error', 'Supabase: switch OFF "Confirm email" (Authentication -> Sign In / Providers)')
  auth.currentUser = toUser(auth, result.data.user)
  return { user: auth.currentUser }
}

export async function signOut(auth) {
  await auth.app.client.auth.signOut({ scope: 'local' })
  auth.currentUser = null
}

export async function sendPasswordResetEmail(auth, email) {
  const result = await auth.app.client.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })
  if (result.error) throw new Error(result.error.message)
}

export async function updatePassword(user, newPassword) {
  const result = await user._auth.app.client.auth.updateUser({ password: newPassword })
  if (result.error) throw new Error(result.error.message)
}

export const EmailAuthProvider = {
  credential: function (email, password) {
    return { email: email, password: password }
  },
}

export async function reauthenticateWithCredential(user, credential) {
  const check = initializeApp({}, 'check-' + Date.now())
  const result = await check.client.auth.signInWithPassword(credential)
  if (result.error) throw fail('auth/wrong-password', 'Old password is wrong')
  await check.client.auth.signOut({ scope: 'local' })
}

// ---------------- database (Firestore lite look-alike) ----------------
export function getFirestore(app) {
  return { client: app.client }
}
export function collection(store, name) {
  return { store: store, col: name, conditions: [] }
}
export function doc(store, name, id) {
  return { store: store, col: name, id: id }
}
export function where(field, operator, value) {
  return { field: field, value: value }
}
export function query(reference, ...conditions) {
  return { ...reference, conditions: conditions }
}

export async function getDocs(reference) {
  const docs = []
  for (let from = 0; ; from += PAGE) {
    let request = reference.store.client.from('docs').select('id,data').eq('col', reference.col)
    for (const condition of reference.conditions) {
      request = request.eq('data->>' + condition.field, String(condition.value))
    }
    const rows = dbFail(await request.order('id').range(from, from + PAGE - 1))
    for (const row of rows) {
      docs.push({ id: row.id, data: () => row.data })
    }
    if (rows.length < PAGE) break
  }
  return { docs: docs }
}

export async function getDoc(reference) {
  // The login "phone book" is read through a safe database function
  if (reference.col === 'loginIds') {
    const email = dbFail(await reference.store.client.rpc('find_login_email', { p_key: reference.id }))
    return { id: reference.id, exists: () => !!email, data: () => ({ email: email }) }
  }
  const row = dbFail(await reference.store.client.from('docs').select('id,data')
    .eq('col', reference.col).eq('id', reference.id).maybeSingle())
  return { id: reference.id, exists: () => !!row, data: () => (row ? row.data : undefined) }
}

export async function setDoc(reference, data) {
  // DEMO MODE (Dean only): "Start demo" saves a copy of ALL data,
  // "Stop demo" puts that copy back, so the data is exactly as before the demo.
  if (reference.col === 'settings' && reference.id === 'main') {
    const current = await getDoc(reference)
    const wasOn = !!(current.exists() && current.data().trialMode)
    if (!wasOn && data.trialMode) dbFail(await reference.store.client.rpc('demo_start'))
    if (wasOn && !data.trialMode) {
      dbFail(await reference.store.client.rpc('demo_stop'))
      setTimeout(function () { location.reload() }, 1500)
      return
    }
  }
  dbFail(await reference.store.client.from('docs').upsert({ col: reference.col, id: reference.id, data: data }))
}

export async function addDoc(reference, data) {
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20)
  dbFail(await reference.store.client.from('docs').insert({ col: reference.col, id: id, data: data }))
  return { id: id }
}

export async function updateDoc(reference, changes) {
  dbFail(await reference.store.client.rpc('doc_update', { p_col: reference.col, p_id: reference.id, p_changes: changes }))
}

export async function deleteDoc(reference) {
  dbFail(await reference.store.client.from('docs').delete().eq('col', reference.col).eq('id', reference.id))
}
