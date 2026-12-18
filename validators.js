// Input sanitisation + fake-data detection for the registration form.
// Pure functions (no DOM) so they can be unit-tested in Node.

const BLOCKED_NAMES = new Set([
  "user","users","username","admin","administrator","root","test","tester","testing","demo","guest","anonymous",
  "anon","unknown","name","fullname","firstname","lastname","fake","fakename","sample","example","null","none",
  "nobody","someone","hacker","hackerman","visitor","customer","client","person","human","bot","robot","abc",
  "abcd","abcde","xyz","asdf","qwerty","qwe","asd","zxc","hello","hi","hey","yo","nick","nickname","noname",
  "johndoe","janedoe","john","doe","foo","bar","foobar","lorem","ipsum","temp","temporary","random","mickey",
  "mickeymouse","donaldduck","spiderman","spider","superman","batman","ironman","hulk","thor","thanos","joker",
  "deadpool","wolverine","captainamerica","blackwidow","hawkeye","antman","aquaman","flash","wonderwoman",
  "naruto","sasuke","goku","luffy","pikachu","mario","luigi","shinchan","doraemon","nobita","chotabheem",
  "tarzan","santa","sherlock","dracula","voldemort","harrypotter","jamesbond","tonystark","peterparker",
  "brucewayne","clarkkent","elonmusk","trump","modi","god","devil","satan","king","queen","boss","sir","madam",
  "dude","bro","man","woman","boy","girl","kid","baby","idiot","stupid","fool","noob","pro","ninja","legend"
]);

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

function hasKeyboardMash(s, len = 4) {
  const t = s.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    const rev = [...row].reverse().join("");
    for (const r of [row, rev]) {
      for (let i = 0; i + len <= r.length; i++) {
        if (t.includes(r.slice(i, i + len))) return true;
      }
    }
  }
  return false;
}

function hasAlphabetRun(s, len = 4) {
  const t = s.toLowerCase();
  const rev = [...ALPHABET].reverse().join("");
  for (const a of [ALPHABET, rev]) {
    for (let i = 0; i + len <= a.length; i++) {
      if (t.includes(a.slice(i, i + len))) return true;
    }
  }
  return false;
}

function looksRandom(word) {
  const w = word.toLowerCase();
  if (/(.)\1\1/.test(w)) return "repeats the same letter too many times";
  if (w.length >= 3 && !/[aeiouy]/.test(w)) return "does not look like a real name";
  if (/[^aeiouy]{5,}/.test(w)) return "does not look like a real name";
  if (hasKeyboardMash(w)) return "looks like random keyboard typing";
  if (hasAlphabetRun(w)) return "looks like a letter sequence";
  const distinct = new Set(w).size;
  if (w.length >= 4 && distinct <= 2) return "looks like random repeated letters";
  if (w.length >= 6 && distinct <= 3) return "looks like random repeated letters";
  // repeating chunk like "abab", "xyzxyz"
  if (/^(.{2,3})\1+$/.test(w)) return "looks like a repeated pattern";
  return null;
}

/** Remove everything except letters and single spaces (used while typing). */
export function cleanNameInput(raw) {
  return String(raw)
    .replace(/[^\p{L} ]/gu, "")
    .replace(/ {2,}/g, " ")
    .replace(/^ /, "")
    .slice(0, 40);
}

/** @returns {{ok:boolean, value:string, error?:string}} */
export function validateName(raw) {
  const value = cleanNameInput(String(raw ?? "").trim()).trim();
  if (!value) return { ok: false, value, error: "Please enter your name." };
  if (/[^\p{L} ]/u.test(String(raw).trim()))
    return { ok: false, value, error: "Name can contain letters only - no numbers or special characters." };
  const words = value.split(" ");
  const letters = value.replace(/ /g, "");
  if (letters.length < 3) return { ok: false, value, error: "Name is too short (minimum 3 letters)." };
  if (words.some((w) => w.length < 2)) return { ok: false, value, error: "Each part of your name needs at least 2 letters." };
  if (value.length > 40) return { ok: false, value, error: "Name is too long (maximum 40 characters)." };

  const joined = letters.toLowerCase();
  if (BLOCKED_NAMES.has(joined) || words.some((w) => BLOCKED_NAMES.has(w.toLowerCase()) && words.length === 1))
    return { ok: false, value, error: "Please enter your real name - placeholder or character names are not accepted." };
  if (BLOCKED_NAMES.has(words[0].toLowerCase()) && ["user","admin","test","demo","guest","fake","anonymous","hacker","visitor","unknown","sample"].includes(words[0].toLowerCase()))
    return { ok: false, value, error: "Please enter your real name - placeholder names are not accepted." };

  for (const w of words) {
    const why = looksRandom(w);
    if (why) return { ok: false, value, error: `That name ${why}. Please enter your real name.` };
  }
  if (words.length > 1 && new Set(words.map((w) => w.toLowerCase())).size === 1)
    return { ok: false, value, error: "Please enter your real name." };

  const pretty = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
  return { ok: true, value: pretty };
}

// ------------------------------------------------------------------ email

const DISPOSABLE = new Set([
  "mailinator.com","tempmail.com","temp-mail.org","temp-mail.io","10minutemail.com","10minutemail.net",
  "guerrillamail.com","guerrillamail.net","guerrillamail.org","sharklasers.com","yopmail.com","yopmail.net",
  "trashmail.com","trashmail.net","getnada.com","nada.email","dispostable.com","maildrop.cc","throwawaymail.com",
  "fakeinbox.com","fakemail.net","mailnesia.com","mintemail.com","mohmal.com","emailondeck.com","tempinbox.com",
  "spamgourmet.com","mytemp.email","tempail.com","burnermail.io","discard.email","moakt.com","tmpmail.org",
  "tmpmail.net","mail.tm","1secmail.com","luxusmail.org","armyspy.com","cuvox.de","dayrep.com","einrot.com",
  "fleckens.hu","gustr.com","jourrapide.com","rhyta.com","superrito.com","teleworm.us","inboxkitten.com"
]);

const FAKE_DOMAINS = new Set([
  "example.com","example.org","example.net","test.com","test.org","domain.com","email.com","abc.com","xyz.com",
  "asdf.com","qwerty.com","fake.com","fakemail.com","noemail.com","none.com","null.com","user.com","admin.com",
  "demo.com","sample.com","mail.test","localhost.com","a.com","b.com","aa.com","aaa.com","abcd.com"
]);

const FAKE_LOCALS = new Set([
  "test","tester","testing","user","username","admin","administrator","root","demo","fake","fakemail","sample",
  "example","abc","abcd","abcde","xyz","asdf","qwerty","qwe","name","email","mail","noreply","none","null",
  "nobody","anonymous","anon","guest","hacker","hello","hi","spiderman","superman","batman","ironman","random",
  "temp","temporary","foo","bar","aaa","bbb","ccc","abc123","test123","user123","admin123"
]);

const TYPO_DOMAINS = {
  "gmial.com":"gmail.com","gmai.com":"gmail.com","gmaill.com":"gmail.com","gamil.com":"gmail.com",
  "gnail.com":"gmail.com","gmail.co":"gmail.com","gmail.con":"gmail.com","gmail.cm":"gmail.com",
  "gmail.om":"gmail.com","gmal.com":"gmail.com","gmil.com":"gmail.com","gmail.in":"gmail.com",
  "yaho.com":"yahoo.com","yahho.com":"yahoo.com","yahoo.co":"yahoo.com","yahoo.con":"yahoo.com",
  "hotmial.com":"hotmail.com","hotmal.com":"hotmail.com","hotmail.con":"hotmail.com",
  "outlok.com":"outlook.com","outlook.con":"outlook.com","iclod.com":"icloud.com","icloud.con":"icloud.com"
};

export function cleanEmailInput(raw) {
  return String(raw).replace(/\s+/g, "").slice(0, 100);
}

/** @returns {{ok:boolean, value:string, error?:string}} */
export function validateEmail(raw) {
  const value = cleanEmailInput(String(raw ?? "")).toLowerCase();
  if (!value) return { ok: false, value, error: "Please enter your email address." };
  if (value.length > 100) return { ok: false, value, error: "Email is too long." };
  if (!/^[a-z0-9._+-]+@[a-z0-9.-]+$/.test(value) || (value.match(/@/g) || []).length !== 1)
    return { ok: false, value, error: "Please enter a valid email address (letters, numbers, . _ + - only)." };

  const [local, domain] = value.split("@");
  if (!local || !domain) return { ok: false, value, error: "Please enter a valid email address." };
  if (/^[._+-]|[._+-]$/.test(local) || /\.\./.test(local))
    return { ok: false, value, error: "That email address format is not valid." };
  if (local.length < 4) return { ok: false, value, error: "Email name is too short to be real." };
  if (local.length > 64) return { ok: false, value, error: "Email name is too long." };

  const labels = domain.split(".");
  if (labels.length < 2 || labels.some((l) => !l || l.length > 63 || /^-|-$/.test(l)))
    return { ok: false, value, error: "That email domain is not valid." };
  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,24}$/.test(tld)) return { ok: false, value, error: "That email domain is not valid." };

  if (TYPO_DOMAINS[domain])
    return { ok: false, value, error: `Did you mean @${TYPO_DOMAINS[domain]} ?` };
  if (DISPOSABLE.has(domain)) return { ok: false, value, error: "Temporary / disposable email addresses are not accepted." };
  if (FAKE_DOMAINS.has(domain)) return { ok: false, value, error: "Please use your real email address." };

  const bare = local.replace(/[._+-]/g, "");
  if (FAKE_LOCALS.has(bare) || FAKE_LOCALS.has(local))
    return { ok: false, value, error: "Please use your real email address - placeholder emails are not accepted." };
  if (/^\d+$/.test(bare)) return { ok: false, value, error: "Email name cannot be only numbers." };

  const alpha = bare.replace(/\d/g, "");
  if (alpha.length < 3) return { ok: false, value, error: "Email name looks fake. Please use your real address." };
  if (/(.)\1\1\1/.test(bare)) return { ok: false, value, error: "Email looks random. Please use your real address." };
  if (hasKeyboardMash(alpha, 5) || hasAlphabetRun(alpha, 5))
    return { ok: false, value, error: "Email looks random. Please use your real address." };
  if (alpha.length >= 5 && new Set(alpha).size <= 2)
    return { ok: false, value, error: "Email looks random. Please use your real address." };

  if (domain === "gmail.com" || domain === "googlemail.com") {
    if (!/^[a-z0-9.]+$/.test(local) || local.length < 6 || local.length > 30)
      return { ok: false, value, error: "Gmail addresses use 6-30 letters, numbers or dots only." };
  }
  return { ok: true, value };
}
