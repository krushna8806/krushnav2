import { CONFIG, firebaseConfigured } from "./config.js";
import { validateName, validateEmail, cleanNameInput, cleanEmailInput } from "./validators.js";
import {
  initStore, storageMode, addVisitor, addActivity,
  adminSignIn, adminSignOut, listVisitors, listActivity, authProblemInfo, storageProblem,
} from "./storage.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// -------------------------------------------------------------------- state
const LS_USER = "kc_user";
const LS_POPUP = "kc_social_shown";
const LS_LOCK = "kc_admin_lock";
const SESSION = (() => {
  try {
    let s = sessionStorage.getItem("kc_sid");
    if (!s) { s = Math.random().toString(36).slice(2, 10); sessionStorage.setItem("kc_sid", s); }
    return s;
  } catch { return "nosession"; }
})();

// Registration is remembered for 30 days in THREE places (localStorage, a cookie, sessionStorage),
// so a refresh - or a browser that blocks one of them - does not ask the visitor to register again.
const USER_TTL = 30 * 864e5;
const cookiePath = location.pathname.replace(/[^/]*$/, "") || "/";
function readCookie(n) {
  try { const m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)")); return m ? decodeURIComponent(m[1]) : null; } catch { return null; }
}
function writeCookie(n, v, ms) {
  try {
    document.cookie = n + "=" + encodeURIComponent(v) + "; max-age=" + Math.floor(ms / 1000) + "; path=" + cookiePath +
      "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  } catch { /* ignore */ }
}
function saveUser(u) {
  const s = JSON.stringify(u);
  try { localStorage.setItem(LS_USER, s); } catch { /* ignore */ }
  try { sessionStorage.setItem(LS_USER, s); } catch { /* ignore */ }
  writeCookie(LS_USER, s, USER_TTL);
}
function loadUser() {
  const sources = [
    () => localStorage.getItem(LS_USER),
    () => readCookie(LS_USER),
    () => sessionStorage.getItem(LS_USER),
  ];
  for (const get of sources) {
    try {
      const u = JSON.parse(get() || "null");
      if (u && u.name && u.email && validateName(u.name).ok && validateEmail(u.email).ok &&
          Date.now() - (u.regAt || 0) < USER_TTL) {
        saveUser(u);            // re-sync the other storage places
        return u;
      }
    } catch { /* try next source */ }
  }
  return null;
}
let user = loadUser();

function log(type, detail = "") {
  addActivity({
    time: new Date().toISOString(),
    type,
    detail: String(detail).slice(0, 200),
    name: user ? user.name : "Anonymous",
    session: SESSION,
  });
}

function toast(msg, ms = 3200) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), ms);
}

// ------------------------------------------------------------- matrix rain
function startRain(canvas, { speed = 1, color = "#00ff9c", fade = 0.07, size = 16 } = {}) {
  const ctx = canvas.getContext("2d");
  const chars = "01アイウエオカキクケコサシスセソタチツテトナニヌネノ{}[]<>/\\$#%&*+=ABCDEF";
  let w, h, cols, drops, raf, last = 0, running = true;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
    const fs = size * dpr;
    ctx.font = fs + "px monospace";
    cols = Math.ceil(w / fs);
    drops = Array.from({ length: cols }, () => Math.random() * -60);
    canvas._fs = fs;
  }
  resize();
  addEventListener("resize", resize);
  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (t - last < 45 / speed) return;
    last = t;
    ctx.fillStyle = `rgba(0,0,0,${fade})`;
    ctx.fillRect(0, 0, w, h);
    const fs = canvas._fs;
    for (let i = 0; i < cols; i++) {
      const ch = chars[(Math.random() * chars.length) | 0];
      const y = drops[i] * fs;
      ctx.fillStyle = Math.random() > 0.975 ? "#eafff6" : color;
      ctx.fillText(ch, i * fs, y);
      if (y > h && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 1;
    }
  }
  raf = requestAnimationFrame(frame);
  return () => { running = false; cancelAnimationFrame(raf); removeEventListener("resize", resize); };
}

// ------------------------------------------------------------- text effects
async function typeInto(el, text, delay = 55) {
  el.textContent = "";
  for (const ch of text) { el.textContent += ch; await sleep(delay); }
}

function scrambleReveal(el, finalText, duration = 1400) {
  const glyphs = "!<>-_\\/[]{}=+*^?#01";
  const start = performance.now();
  return new Promise((resolve) => {
    (function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      let out = "";
      for (let i = 0; i < finalText.length; i++) {
        const ch = finalText[i];
        if (ch === " ") { out += " "; continue; }
        out += i < finalText.length * p ? ch : glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(tick); else { el.textContent = finalText; resolve(); }
    })(start);
  });
}

// --------------------------------------------------------------------- intro
async function runIntro() {
  const intro = $("#intro");
  const total = CONFIG.introSeconds * 1000;
  const lines = [
    ["info", "[  0.001 ] booting secure shell v7.3 ..."],
    ["", "[  0.314 ] mounting encrypted volume /dev/krushna ..... OK"],
    ["info", "[  0.892 ] loading toolkit: nmap burpsuite metasploit zap wireshark nessus"],
    ["", "[  1.640 ] spoofing MAC address ........................ OK"],
    ["warn", "[  2.215 ] WARNING: firewall detected on port 443"],
    ["", "[  2.770 ] enumerating subdomains ...................... 42 found"],
    ["", "[  3.508 ] fuzzing input fields ......................... OK"],
    ["bad", "[  4.190 ] ALERT: SQL injection point located  '  OR 1=1 --"],
    ["", "[  4.866 ] ' UNION SELECT user,pass FROM admin ........ blocked by patch"],
    ["info", "[  5.532 ] reporting finding -> responsible disclosure"],
    ["", "[  6.304 ] hardening systems ........................... OK"],
    ["", "[  7.010 ] verifying integrity checksum ................. OK"],
    ["info", "[  7.640 ] authenticating visitor ...................... "],
  ];
  const box = $("#introLines");
  const fill = $("#introFill");
  const pct = $("#introPct");
  const terminal = $(".intro-terminal");
  const reveal = $("#introReveal");

  const stopRain = startRain($("#introRain"), { speed: 1.2, fade: 0.06 });
  if (user) { const s = $("#introSkip"); s.hidden = false; }

  let finished = false;
  const done = () => {
    if (finished) return; finished = true;
    intro.classList.add("out");
    document.body.classList.remove("is-intro");
    setTimeout(() => { stopRain(); intro.remove(); }, 900);
    finishResolve();
  };
  let finishResolve; const finished$ = new Promise((r) => (finishResolve = r));
  $("#introSkip").addEventListener("click", done);

  const t0 = performance.now();
  // progress bar over 0 -> 7.9 s
  (function prog(now) {
    if (finished) return;
    const p = Math.min(1, (now - t0) / (total * 0.79));
    fill.style.width = p * 100 + "%";
    pct.textContent = Math.floor(p * 100) + "%";
    if (p < 1) requestAnimationFrame(prog);
  })(t0);

  // lines spread across 0.2 -> 7.7 s
  lines.forEach(([cls, text], i) => {
    setTimeout(() => {
      if (finished) return;
      const d = document.createElement("div");
      if (cls) d.className = cls;
      d.textContent = text;
      box.appendChild(d);
      while (box.children.length > 11) box.firstChild.remove();
    }, 200 + (i * (total * 0.75)) / lines.length);
  });

  setTimeout(() => { if (!finished) terminal.classList.add("fade"); }, total * 0.8);
  setTimeout(() => {
    if (finished) return;
    reveal.classList.add("show");
    $(".intro-name").classList.add("on");
  }, total * 0.82);
  setTimeout(done, total);
  await finished$;
}

// ---------------------------------------------------------------- hero text
async function heroSequence() {
  const nameEl = $("#heroNameText");
  const [r1, r2] = CONFIG.owner.roles;
  const e1 = $("#role1"), e2 = $("#role2"), sep = $("#roleSep");
  if (reduceMotion) { e1.textContent = r1; e2.textContent = r2; sep.classList.add("show"); $$(".hero .reveal").forEach((n) => n.classList.add("in")); return; }
  nameEl.textContent = "";
  await scrambleReveal(nameEl, CONFIG.owner.name, 1300);
  await sleep(150);
  await typeInto(e1, r1, 50);
  sep.classList.add("show");
  await sleep(200);
  await typeInto(e2, r2, 50);
  $$(".hero .reveal").forEach((n, i) => setTimeout(() => n.classList.add("in"), i * 140));
}

// ------------------------------------------------------ scroll reveal & nav
function setupScroll() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$(".reveal").forEach((el) => { if (!el.closest(".hero")) io.observe(el); });
  const nav = $("#nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 30);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const burger = $("#burger"), links = $("#navLinks");
  burger.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
  });
  $$("a", links).forEach((a) => a.addEventListener("click", () => { links.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }));
  $("#year").textContent = new Date().getFullYear();
}

// ------------------------------------------------------- tracked link clicks
function setupTracking() {
  ["#navResume", "#heroResume"].forEach((sel) => {
    $(sel).addEventListener("click", () => log("resume_download", "Resume downloaded"));
  });
  $("#mailLink").addEventListener("click", () => log("social_click", "email"));
  $("#liLink").addEventListener("click", () => log("social_click", "linkedin (contact)"));
  $("#ghLink").addEventListener("click", () => log("social_click", "github (contact)"));
  $("#socGh").addEventListener("click", () => log("social_click", "github (popup)"));
  $("#socLi").addEventListener("click", () => log("social_click", "linkedin (popup)"));
}

// ------------------------------------------------------------ registration
function lockBody(on) { document.body.classList.toggle("is-locked", on); }

function setupGate() {
  const gate = $("#gate"), form = $("#gateForm");
  const nameI = $("#gName"), mailI = $("#gEmail");
  const nameE = $("#gNameErr"), mailE = $("#gEmailErr");

  const show = (input, errEl, res) => {
    errEl.textContent = res.ok ? "" : res.error;
    input.classList.toggle("bad", !res.ok);
    input.classList.toggle("good", res.ok);
  };

  // live sanitisation while typing
  nameI.addEventListener("input", () => {
    const c = cleanNameInput(nameI.value);
    if (c !== nameI.value) { nameI.value = c; nameE.textContent = "Letters only - numbers and special characters are not allowed."; nameI.classList.add("bad"); }
    else if (nameE.textContent.startsWith("Letters only")) { nameE.textContent = ""; nameI.classList.remove("bad"); }
  });
  nameI.addEventListener("blur", () => { if (nameI.value.trim()) show(nameI, nameE, validateName(nameI.value)); });
  mailI.addEventListener("input", () => {
    const c = cleanEmailInput(mailI.value);
    if (c !== mailI.value) mailI.value = c;
    mailE.textContent = ""; mailI.classList.remove("bad", "good");
  });
  mailI.addEventListener("blur", () => { if (mailI.value.trim()) show(mailI, mailE, validateEmail(mailI.value)); });

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const n = validateName(nameI.value);
    const m = validateEmail(mailI.value);
    show(nameI, nameE, n); show(mailI, mailE, m);
    if (!n.ok || !m.ok) {
      form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
      (n.ok ? mailI : nameI).focus();
      return;
    }
    user = { name: n.value, email: m.value, regAt: Date.now() };
    saveUser(user);
    addVisitor({
      name: user.name, email: user.email, time: new Date(user.regAt).toISOString(),
      ua: (navigator.userAgent || "").slice(0, 190),
    });
    log("register", user.email);
    gate.hidden = true; lockBody(false);
    await greetUser(true);
    scheduleSocialPopup();
  });

  return {
    open() { gate.hidden = false; lockBody(true); setTimeout(() => nameI.focus(), 250); },
  };
}

// ------------------------------------------------------------ voice & sound
// Robotic greeting: the browser's built-in text-to-speech (deep, slowed pitch) + synthesised
// sci-fi sound effects made with the Web Audio API. No audio files are needed.
const LS_MUTE = "kc_voice_muted";
const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
let audioCtx = null;
const isMuted = () => { try { return localStorage.getItem(LS_MUTE) === "1"; } catch { return false; } };
const setMuted = (m) => { try { localStorage.setItem(LS_MUTE, m ? "1" : "0"); } catch { /* ignore */ } };

function getCtx() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch { return null; }
}
function tone({ f0, f1 = f0, dur = 0.1, type = "square", vol = 0.05, delay = 0 }) {
  if (isMuted()) return;
  const c = getCtx(); if (!c) return;
  try {
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* ignore */ }
}
const sfxPowerUp = () => { tone({ f0: 110, f1: 880, dur: 0.55, type: "sawtooth", vol: 0.05 }); tone({ f0: 220, f1: 1760, dur: 0.55, type: "square", vol: 0.025, delay: 0.05 }); };
const sfxBlip = () => tone({ f0: 900 + Math.random() * 500, dur: 0.035, type: "square", vol: 0.02 });
const sfxDone = () => [660, 880, 1320].forEach((f, i) => tone({ f0: f, dur: 0.12, type: "triangle", vol: 0.05, delay: i * 0.09 }));

function pickVoice() {
  const vs = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  const prefs = [/google uk english male/i, /microsoft (mark|david|ravi|guy)/i, /daniel/i, /alex/i, /fred/i, /male/i, /google us english/i];
  for (const p of prefs) { const v = vs.find((x) => p.test(x.name)); if (v) return v; }
  return vs[0] || null;
}
let activeUtterance = null;   // keep a reference so the browser does not garbage-collect it mid-speech
function speak(text, onDone) {
  if (!canSpeak || isMuted()) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    u.pitch = 0.55;   // low = deeper, more robotic
    u.rate = 0.92;
    u.volume = 1;
    u.onend = u.onerror = () => { activeUtterance = null; onDone && onDone(); };
    activeUtterance = u;
    speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}
function stopSpeaking() { try { if (canSpeak) speechSynthesis.cancel(); } catch { /* ignore */ } }

async function greetUser(isFirst) {
  const hero = $("#heroGreet");
  hero.textContent = isFirst ? `> Hello, ${user.name}. Access granted.` : `> Welcome back, ${user.name}.`;
  hero.hidden = false;

  if (!isFirst) { toast(`Welcome back, ${user.name}`); return; }

  const g = $("#greet"), nm = $("#greetName"), line = $("#greetLine"), eq = $("#greetEq");
  const muteBtn = $("#greetMute"), skipBtn = $("#greetSkip");
  const firstName = user.name.split(" ")[0];
  const text = `Hello ${firstName}, how was your day? Welcome to my portfolio.`;

  nm.textContent = "";
  const hi = document.createElement("span"); hi.textContent = "Welcome, ";
  nm.append(hi, document.createTextNode(user.name));   // textContent-safe
  line.textContent = "";
  g.classList.remove("out"); g.hidden = false;
  const stopRain = startRain($("#greetRain"), { speed: 1.4, fade: 0.08 });

  const renderMute = () => {
    muteBtn.textContent = isMuted() ? "Sound: OFF" : "Sound: ON";
    muteBtn.setAttribute("aria-pressed", String(isMuted()));
    eq.classList.toggle("talking", !isMuted() && speaking);
  };
  let speaking = false, skipped = false;
  muteBtn.onclick = () => { const m = !isMuted(); setMuted(m); if (m) stopSpeaking(); renderMute(); };
  const skipped$ = new Promise((res) => { skipBtn.onclick = () => { skipped = true; res(); }; });

  // These run straight away, inside the click that submitted the form - browsers only allow sound after a click.
  getCtx(); sfxPowerUp();
  let speechDone; const spoken$ = new Promise((res) => (speechDone = res));
  speaking = speak(`Access granted. Hello ${firstName}. How was your day? Welcome to my portfolio.`, () => { speaking = false; renderMute(); speechDone(); });
  renderMute();

  (async () => {   // typed text with data-blip sounds
    for (const ch of text) {
      if (skipped) break;
      line.textContent += ch;
      if (ch !== " ") sfxBlip();
      await sleep(42);
    }
    line.textContent = text;
  })();

  await Promise.race([
    skipped$,
    Promise.all([sleep(4200), speaking ? spoken$ : Promise.resolve()]),
    sleep(12000),                       // never keep the visitor waiting longer than this
  ]);

  stopSpeaking(); speaking = false; renderMute();
  line.textContent = text;
  sfxDone();
  g.classList.add("out");
  await sleep(800);
  g.hidden = true; stopRain();
}

// ----------------------------------------------------------- social popup
let popupTimer = null;
function popupAlreadyShown() { try { return localStorage.getItem(LS_POPUP) === "1"; } catch { return true; } }

function scheduleSocialPopup() {
  if (!user || popupAlreadyShown() || popupTimer) return;
  const due = (user.regAt || Date.now()) + CONFIG.socialPopupDelaySeconds * 1000;
  const wait = Math.max(5000, due - Date.now());
  popupTimer = setTimeout(showSocialPopup, wait);
}

function showSocialPopup() {
  popupTimer = null;
  if (popupAlreadyShown()) return;
  // never interrupt the admin / login / gate screens - retry shortly
  if (!$("#admin").hidden || !$("#login").hidden || !$("#gate").hidden || !$("#greet").hidden || !$("#fLogin").hidden || !$("#fExplore").hidden) {
    popupTimer = setTimeout(showSocialPopup, 8000); return;
  }
  try { localStorage.setItem(LS_POPUP, "1"); } catch { /* ignore */ }   // mark BEFORE showing -> only ever once
  log("popup_shown", "social popup");

  const el = $("#social");
  // image fallbacks
  const gh = $("#socGhImg"); gh.onerror = () => { gh.onerror = null; gh.src = "avatar.svg"; };
  const li = $("#socLiImg");
  li.onerror = () => { li.onerror = null; li.src = "linkedin-profile.svg"; };
  if (li.complete && li.naturalWidth === 0) li.src = "linkedin-profile.svg";

  el.hidden = false; lockBody(true);
  const close = () => { el.hidden = true; lockBody(false); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  $("#socialClose").onclick = close;
  $("#socialLater").onclick = close;
  el.onclick = (e) => { if (e.target === el) close(); };
}

// ------------------------------------------------------------- admin portal
function getLock(key = LS_LOCK) {
  try { return JSON.parse(localStorage.getItem(key) || "null") || { fails: 0, until: 0 }; } catch { return { fails: 0, until: 0 }; }
}
function setLock(l, key = LS_LOCK) { try { localStorage.setItem(key, JSON.stringify(l)); } catch { /* ignore */ } }

function fmtTime(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return String(iso || "");
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function setupAdmin() {
  const login = $("#login"), form = $("#loginForm"), err = $("#loginErr"), btn = $("#loginBtn");
  const uI = $("#lUser"), pI = $("#lPass");
  let lockTimer = null;

  function renderLock() {
    clearInterval(lockTimer);
    const l = getLock();
    const left = l.until - Date.now();
    if (left > 0) {
      btn.disabled = true; uI.disabled = true; pI.disabled = true;
      const tick = () => {
        const r = getLock().until - Date.now();
        if (r <= 0) { clearInterval(lockTimer); setLock({ fails: 0, until: 0 }); err.textContent = ""; btn.disabled = false; uI.disabled = false; pI.disabled = false; return; }
        err.classList.remove("info");
        err.textContent = `Too many failed attempts. Locked for ${mmss(r)}.`;
      };
      tick(); lockTimer = setInterval(tick, 1000);
      return true;
    }
    if (l.until && l.until <= Date.now()) setLock({ fails: 0, until: 0 });
    btn.disabled = false; uI.disabled = false; pI.disabled = false;
    return false;
  }

  function open() {
    login.hidden = false; lockBody(true);
    err.textContent = ""; uI.value = ""; pI.value = "";
    if (!renderLock()) setTimeout(() => uI.focus(), 200);
  }
  function close() { login.hidden = true; clearInterval(lockTimer); if ($("#admin").hidden) lockBody(false); pI.value = ""; }
  $("#loginClose").addEventListener("click", close);
  login.addEventListener("click", (e) => { if (e.target === login) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !login.hidden) close(); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (renderLock()) return;
    const u = uI.value.trim().toLowerCase();
    const p = pI.value;
    btn.disabled = true; btn.textContent = "Authenticating...";
    const okUser = u === CONFIG.adminUsername;
    // always run the password check so timing doesn't reveal which field was wrong
    const okPass = await adminSignIn(p);
    btn.textContent = "Authenticate";
    const svcProblem = !okPass ? authProblemInfo() : "";
    if (svcProblem) {   // not a wrong password: the login service itself has a problem - say so, don't count it
      btn.disabled = false;
      err.classList.remove("info");
      err.textContent = svcProblem === "auth/too-many-requests"
        ? "Firebase has temporarily blocked logins after too many tries. Wait a few minutes and retry."
        : `Login service error (${svcProblem}). Check the Firebase setup in the guide.`;
      return;
    }
    if (okUser && okPass) {
      setLock({ fails: 0, until: 0 });
      log("admin_login_ok", "admin signed in");
      login.hidden = true; pI.value = "";
      openAdmin();
      return;
    }
    if (okPass && !okUser) await adminSignOut();
    const l = getLock();
    l.fails = (l.fails || 0) + 1;
    log("admin_login_fail", `wrong credentials (attempt ${l.fails})`);
    if (l.fails >= CONFIG.maxLoginAttempts) {
      l.until = Date.now() + CONFIG.lockoutMinutes * 60 * 1000;
      setLock(l);
      pI.value = "";
      renderLock();
    } else {
      setLock(l);
      btn.disabled = false;
      err.classList.remove("info");
      err.textContent = `Access denied. ${CONFIG.maxLoginAttempts - l.fails} attempt(s) remaining.`;
      pI.value = "";
    }
    form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
  });

  // hidden trigger: 3 quick clicks / taps on the name in the hero
  const nameEl = $("#heroName");
  let clicks = 0, timer = null;
  nameEl.addEventListener("click", () => {
    clicks++;
    clearTimeout(timer);
    timer = setTimeout(() => (clicks = 0), 1200);
    if (clicks >= 3) { clicks = 0; open(); }
  });
  // optional backup: open yoursite/#portal
  if (location.hash === "#portal") { history.replaceState(null, "", location.pathname); window.__openPortal = open; }

  return { open };
}

let adminData = { users: [], acts: [] };

async function openAdmin() {
  const panel = $("#admin");
  panel.hidden = false; lockBody(true);
  await refreshAdmin();
}

async function refreshAdmin() {
  await initStore();
  const mode = storageMode();
  const pill = $("#adminMode");
  pill.textContent = mode === "firebase" ? "LIVE · shared database" : "LOCAL MODE";
  pill.className = "pill" + (mode === "local" ? " local" : "");
  const note = $("#adminNote");
  if (mode === "local") {
    note.hidden = false;
    note.textContent = firebaseConfigured()
      ? "Firebase is filled in but could not start (" + (storageProblem() || "unknown error") + "). Visitors are NOT being shared. Check config.js values and that this domain is listed under Firebase > Authentication > Settings > Authorized domains."
      : "Local mode: showing only data saved in THIS browser, so visitors on other devices will NOT appear here. Add your Firebase values to config.js (guide, Part 3) to see everyone.";
  } else note.hidden = true;

  try {
    const [users, acts] = await Promise.all([listVisitors(), listActivity()]);
    adminData = { users, acts };
  } catch (e) {
    adminData = { users: [], acts: [] };
    note.hidden = false;
    note.textContent = "Could not read the database (" + (e?.code || e?.message || "error") + "). Check your Firestore rules and that the admin user exists in Firebase Authentication.";
  }
  renderAdmin();
}

function td(text, cls) {
  const c = document.createElement("td");
  if (cls) c.className = cls;
  c.textContent = text;
  return c;
}

function renderAdmin() {
  const { users, acts } = adminData;
  const ub = $("#usersBody"), ab = $("#activityBody");
  ub.replaceChildren(); ab.replaceChildren();

  if (!users.length) {
    const tr = document.createElement("tr"); const c = td("No registered visitors yet.", "empty"); c.colSpan = 4; tr.append(c); ub.append(tr);
  }
  users.forEach((u, i) => {
    const tr = document.createElement("tr");
    tr.append(td(String(i + 1), "mono"), td(u.name), td(u.email), td(fmtTime(u.time), "mono"));
    ub.append(tr);
  });

  if (!acts.length) {
    const tr = document.createElement("tr"); const c = td("No activity recorded yet.", "empty"); c.colSpan = 4; tr.append(c); ab.append(tr);
  }
  acts.forEach((a) => {
    const tr = document.createElement("tr");
    const evTd = document.createElement("td");
    const sp = document.createElement("span");
    sp.className = "ev " + String(a.type || "").replace(/[^a-z_]/g, "");
    sp.textContent = String(a.type || "").replace(/_/g, " ");
    evTd.append(sp);
    tr.append(td(fmtTime(a.time), "mono"), evTd, td(a.name || "Anonymous"), td(a.detail || ""));
    ab.append(tr);
  });

  const dayAgo = Date.now() - 864e5;
  $("#stUsers").textContent = users.length;
  $("#stVisits").textContent = acts.filter((a) => a.type === "visit").length;
  $("#stResume").textContent = acts.filter((a) => a.type === "resume_download").length;
  $("#stDay").textContent = acts.filter((a) => new Date(a.time).getTime() > dayAgo).length;
}

function csvCell(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;          // neutralise spreadsheet formulas
  return '"' + s.replace(/"/g, '""') + '"';
}
function exportCsv() {
  const tab = $(".tab.active").dataset.tab;
  const rows = tab === "users"
    ? [["Name", "Email", "Registered at"], ...adminData.users.map((u) => [u.name, u.email, fmtTime(u.time)])]
    : [["Time", "Event", "Visitor", "Details"], ...adminData.acts.map((a) => [fmtTime(a.time), a.type, a.name, a.detail])];
  const blob = new Blob([rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (tab === "users" ? "registered-users" : "activity-log") + ".csv";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function setupAdminPanel() {
  $("#admRefresh").addEventListener("click", async () => { await refreshAdmin(); toast("Refreshed"); });
  $("#admCsv").addEventListener("click", exportCsv);
  $("#admLogout").addEventListener("click", async () => {
    await adminSignOut();
    $("#admin").hidden = true; lockBody(false);
    adminData = { users: [], acts: [] };
    toast("Logged out");
  });
  $$(".tab").forEach((t) => t.addEventListener("click", () => {
    $$(".tab").forEach((x) => x.classList.toggle("active", x === t));
    $("#tab-users").hidden = t.dataset.tab !== "users";
    $("#tab-activity").hidden = t.dataset.tab !== "activity";
  }));
}

// ------------------------------------------------------- findings vault
// The Drive link is stored ENCRYPTED (AES-GCM, key derived from username + password),
// so it is not readable in the page source. It can only be unlocked with the right login.
const LS_FLOCK = "kc_findings_lock";
const VAULT = {"salt": "fPCWPHbIZLvqHRAJyfK7iw==", "iv": "mzNgY+4NZtiOwuJl", "iter": 600000, "ct": "+I4aFRuzxywoi+0YW0ZQHHz/wS7EbSwQK9BEIt9Ixl3Wi+/mLg4IWyTO4ZHf+WFC4ZX+XxjebOOPGeWOYMMJLo0oNR3l0gd+jGSHKqsMXSTtqw8CnX9p8VNOjRN3HrmKN81nHUf+rQ=="};
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function openVault(username, password) {
  try {
    const enc = new TextEncoder();
    const km = await crypto.subtle.importKey("raw", enc.encode(username.trim().toLowerCase() + ":" + password), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: b64(VAULT.salt), iterations: VAULT.iter, hash: "SHA-256" },
      km, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(VAULT.iv) }, key, b64(VAULT.ct));
    const url = new TextDecoder().decode(plain);
    return url.startsWith("https://drive.google.com/") ? url : null;
  } catch { return null; }
}

function setupFindings() {
  window.__kcFindingsReady = true;
  const login = $("#fLogin"), form = $("#fForm"), err = $("#fErr"), btn = $("#fBtn");
  const uI = $("#fUser"), pI = $("#fPass"), ok = $("#fExplore"), go = $("#fExploreBtn");
  let lockTimer = null, unlockedUrl = null;

  const anyOpen = () => !$("#admin").hidden || !login.hidden || !ok.hidden || !$("#social").hidden || !$("#login").hidden || !$("#gate").hidden;

  function renderLock() {
    clearInterval(lockTimer);
    const l = getLock(LS_FLOCK);
    if (l.until - Date.now() > 0) {
      btn.disabled = uI.disabled = pI.disabled = true;
      const tick = () => {
        const r = getLock(LS_FLOCK).until - Date.now();
        if (r <= 0) {
          clearInterval(lockTimer); setLock({ fails: 0, until: 0 }, LS_FLOCK);
          err.textContent = ""; btn.disabled = uI.disabled = pI.disabled = false; return;
        }
        err.textContent = `Too many failed attempts. Locked for ${mmss(r)}.`;
      };
      tick(); lockTimer = setInterval(tick, 1000);
      return true;
    }
    if (l.until) setLock({ fails: 0, until: 0 }, LS_FLOCK);
    btn.disabled = uI.disabled = pI.disabled = false;
    return false;
  }

  function openLogin() {
    login.hidden = false; lockBody(true);
    err.textContent = ""; uI.value = ""; pI.value = "";
    if (!renderLock()) setTimeout(() => uI.focus(), 200);
  }
  function closeLogin() { login.hidden = true; clearInterval(lockTimer); pI.value = ""; if (!anyOpen()) lockBody(false); }
  function openExplore() { go.href = unlockedUrl; ok.hidden = false; lockBody(true); }
  function closeExplore() { ok.hidden = true; if (!anyOpen()) lockBody(false); }

  $("#exploreFindings").addEventListener("click", () => {
    log("findings_click", "explore my findings");
    if (unlockedUrl) openExplore(); else openLogin();
  });
  $("#fClose").addEventListener("click", closeLogin);
  $("#fExploreClose").addEventListener("click", closeExplore);
  login.addEventListener("click", (e) => { if (e.target === login) closeLogin(); });
  ok.addEventListener("click", (e) => { if (e.target === ok) closeExplore(); });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!login.hidden) closeLogin(); else if (!ok.hidden) closeExplore();
  });
  go.addEventListener("click", () => log("findings_open", "drive opened"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (renderLock()) return;
    btn.disabled = true; btn.textContent = "Verifying...";
    const url = await openVault(uI.value, pI.value);
    btn.textContent = "Unlock";
    if (url) {
      setLock({ fails: 0, until: 0 }, LS_FLOCK);
      unlockedUrl = url;
      log("findings_login_ok", "findings unlocked");
      pI.value = ""; closeLogin(); openExplore();
      return;
    }
    const l = getLock(LS_FLOCK);
    l.fails = (l.fails || 0) + 1;
    log("findings_login_fail", `wrong credentials (attempt ${l.fails})`);
    pI.value = "";
    if (l.fails >= CONFIG.maxLoginAttempts) {
      l.until = Date.now() + CONFIG.lockoutMinutes * 60 * 1000;
      setLock(l, LS_FLOCK); renderLock();
    } else {
      setLock(l, LS_FLOCK);
      btn.disabled = false;
      err.textContent = `Access denied. ${CONFIG.maxLoginAttempts - l.fails} attempt(s) remaining.`;
    }
    form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
  });
}

function refHost() { try { return document.referrer ? new URL(document.referrer).hostname : ""; } catch { return ""; } }

// -------------------------------------------------------------------- boot
async function boot() {
  window.__kcBooted = true;
  // resume link / names come from config so only config.js needs editing
  $$("a[href='resume.pdf']").forEach((a) => { a.href = CONFIG.resume.path; a.setAttribute("download", CONFIG.resume.downloadName); });

  initStore();
  setupScroll();
  setupTracking();
  setupAdminPanel();
  const gate = setupGate();
  const admin = setupAdmin();
  setupFindings();
  startRain($("#bgRain"), { speed: 0.7, fade: 0.1, size: 18 });
  if (canSpeak) { try { speechSynthesis.getVoices(); } catch { /* ignore */ } }

  // glitch heading effect on modal titles
  $$(".glitch").forEach((g) => g.classList.add("on"));

  log("visit", (refHost() ? "from " + refHost() : "direct") + " | " + innerWidth + "x" + innerHeight);

  await runIntro();
  heroSequence();

  if (user) {
    greetUser(false);
    scheduleSocialPopup();
  } else {
    setTimeout(() => gate.open(), reduceMotion ? 0 : 2600);   // let the hero reveal play first
  }
  if (window.__openPortal) window.__openPortal();
}

boot();
