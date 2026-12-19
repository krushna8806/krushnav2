// Storage layer: Firebase (shared, real) or localStorage (demo / local mode).
import { CONFIG, firebaseConfigured } from "./config.js";

const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const LS_VISITORS = "kc_visitors_local";
const LS_ACTIVITY = "kc_activity_local";
const MAX_LOCAL = 500;

let mode = "local"; // "firebase" | "local"
let initError = "";
let authProblem = "";
let fb = null;      // { db, auth, fns }
let ready = null;

function lsGet(key) {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
}
function lsPush(key, rec) {
  try {
    const arr = lsGet(key);
    arr.unshift(rec);
    localStorage.setItem(key, JSON.stringify(arr.slice(0, MAX_LOCAL)));
  } catch { /* storage unavailable */ }
}

export function storageMode() { return mode; }
export function storageProblem() { return initError; }
export function authProblemInfo() { return authProblem; }

export function initStore() {
  if (ready) return ready;
  ready = (async () => {
    if (!firebaseConfigured()) { mode = "local"; return mode; }
    try {
      const [app, fs, au] = await Promise.all([
        import(FB + "firebase-app.js"),
        import(FB + "firebase-firestore.js"),
        import(FB + "firebase-auth.js"),
      ]);
      const appInst = app.initializeApp(CONFIG.firebase);
      fb = { db: fs.getFirestore(appInst), auth: au.getAuth(appInst), fs, au };
      mode = "firebase";
    } catch (err) {
      console.warn("Firebase unavailable, using local mode.", err);
      initError = (err && (err.code || err.message)) ? String(err.code || err.message).slice(0, 120) : "unknown";
      mode = "local";
    }
    return mode;
  })();
  return ready;
}

export async function addVisitor(rec) {
  await initStore();
  if (mode === "local") {
    const list = lsGet(LS_VISITORS);
    if (!list.some((v) => v.email === rec.email)) lsPush(LS_VISITORS, rec);
    return;
  }
  try {
    const { doc, setDoc } = fb.fs;
    await setDoc(doc(fb.db, "visitors", rec.email), rec); // one record per email
  } catch (err) {
    // permission-denied here is normal when the same email registers again (records are never overwritten)
    console.debug("visitor not stored", err?.code);
  }
}

export async function addActivity(rec) {
  await initStore();
  if (mode === "local") return lsPush(LS_ACTIVITY, rec);
  try {
    const { collection, addDoc } = fb.fs;
    await addDoc(collection(fb.db, "activity"), rec);
  } catch (err) {
    console.debug("activity not stored", err?.code);
  }
}

// LOCAL MODE ONLY: salted PBKDF2 verifier (the password itself is not stored anywhere).
// With Firebase configured, the password is checked by Firebase on its servers instead.
const LOCAL_ADMIN = {"salt": "9CkTfvmn2S4ZvqYflwzmHg==", "iter": 600000, "hash": "T3NfVtA58GKcRa9lX/Xfsh7DOMVJ49eAwugDUWrNGuQ="};
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function verifyLocal(password) {
  try {
    const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: b64(LOCAL_ADMIN.salt), iterations: LOCAL_ADMIN.iter, hash: "SHA-256" }, km, 256));
    const want = b64(LOCAL_ADMIN.hash);
    let diff = bits.length ^ want.length;
    for (let i = 0; i < bits.length && i < want.length; i++) diff |= bits[i] ^ want[i];
    return diff === 0;
  } catch { return false; }
}

/** @returns {Promise<boolean>} true if the password is correct */
export async function adminSignIn(password) {
  await initStore();
  if (mode === "firebase") {
    try {
      await fb.au.signInWithEmailAndPassword(fb.auth, CONFIG.adminEmail, password);
      authProblem = "";
      return true;
    } catch (err) {
      const code = (err && err.code) || "";
      const wrongLogin = ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email", "auth/missing-password", "auth/invalid-login-credentials"];
      authProblem = wrongLogin.includes(code) ? "" : (code || "unknown");
      return false;
    }
  }
  return verifyLocal(password);
}

export async function adminSignOut() {
  await initStore();
  if (mode === "firebase") { try { await fb.au.signOut(fb.auth); } catch { /* ignore */ } }
}

async function fetchCollection(name) {
  const { collection, getDocs, query, orderBy, limit } = fb.fs;
  const snap = await getDocs(query(collection(fb.db, name), orderBy("time", "desc"), limit(500)));
  return snap.docs.map((d) => d.data());
}

export async function listVisitors() {
  await initStore();
  return mode === "local" ? lsGet(LS_VISITORS) : fetchCollection("visitors");
}
export async function listActivity() {
  await initStore();
  return mode === "local" ? lsGet(LS_ACTIVITY) : fetchCollection("activity");
}
