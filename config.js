// =====================================================================
//  SITE CONFIG  -  the only file you normally need to edit
// =====================================================================

export const CONFIG = {
  owner: {
    name: "Krushna Chavan",
    roles: ["Penetration Tester", "Ethical Hacker"],
    email: "krushnachavan8806@gmail.com",
    linkedin: "https://www.linkedin.com/in/krushna-chavan-19ba82446/",
    github: "https://github.com/krushna8806",
    githubUser: "krushna8806",
  },

  // Resume file. To update your resume, replace assets/resume.pdf in your
  // GitHub repo (see the guide). Only you can do this - it needs your GitHub login.
  resume: {
    path: "assets/resume.pdf",
    downloadName: "Krushna_Chavan_Resume.pdf",
  },

  // ---------------------------------------------------------------
  //  ADMIN PORTAL
  // ---------------------------------------------------------------
  adminUsername: "ethical",
  maxLoginAttempts: 5,          // wrong tries allowed
  lockoutMinutes: 30,           // timeout after too many wrong tries

  // Timings
  introSeconds: 10,             // opening animation
  socialPopupDelaySeconds: 60,  // social popup appears this long after registration (shown only once)

  // ---------------------------------------------------------------
  //  SHARED DATABASE (Firebase) - needed so YOU can see visitors from
  //  every device. Leave the values empty ("") to run in LOCAL MODE
  //  (data stays inside each visitor's own browser - good for testing only).
  //  Follow the PDF guide, Part 3, then paste your values here.
  // ---------------------------------------------------------------
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: "",
  },
  // The Firebase Authentication user that you create for the admin login.
  // The portal password is checked by Firebase itself (server-side).
  adminEmail: "",

  // LOCAL MODE ONLY: SHA-256 hash of the admin password ("findme").
  // Ignored once Firebase is configured above.
  localPasswordHash: "99dde1d35d1fdd283924d84e6d9f1d82061868f0c7a5478f608b60dc2353fc17",
};

export function firebaseConfigured() {
  const f = CONFIG.firebase;
  return Boolean(f.apiKey && f.projectId && f.appId && CONFIG.adminEmail);
}
