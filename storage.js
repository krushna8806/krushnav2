// Storage layer: Firebase (shared, real) or localStorage (demo / local mode).
import { CONFIG, firebaseConfigured } from "./config.js";

const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const LS_VISITORS = "kc_visitors_local";
const LS_ACTIVITY = "kc_activity_local";
const MAX_LOCAL = 500;

let mode = "local"; // "firebase" | "local"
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
    console.debug("visitor not stored (probably already registered)", err?.code);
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

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** @returns {Promise<boolean>} true if the password is correct */
export async function adminSignIn(password) {
  await initStore();
  if (mode === "firebase") {
    try {
      await fb.au.signInWithEmailAndPassword(fb.auth, CONFIG.adminEmail, password);
      return true;
    } catch { return false; }
  }
  return (await sha256(password)) === CONFIG.localPasswordHash;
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
