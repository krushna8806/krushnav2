# Krushna Chavan | Penetration Tester & Ethical Hacker Portfolio

A personal portfolio website for **Krushna Chavan**, a passionate Penetration Tester and Ethical Hacker. It presents his background, cybersecurity skills, tools, and the vulnerability classes he has discovered, in a hacker-themed single-page layout.

**Live site:** [https://krushna8806.github.io/krushnav2/](https://krushna8806.github.io/krushnav2/)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-optional-FFCA28?style=flat&logo=firebase&logoColor=black)
![Hosted on GitHub Pages](https://img.shields.io/badge/Hosted%20on-GitHub%20Pages-222222?style=flat&logo=github&logoColor=white)

<p align="center">
  <img src="screenshot-hero.jpg" alt="Portfolio home page showing the name Krushna Chavan, the title Penetration Tester and Ethical Hacker, and a hooded hacker illustration" width="100%">
</p>

---

## About the Project

This website serves as a professional portfolio and online resume for a cybersecurity enthusiast with a B.C.A. degree from Vidhyadhan College and Ethical Hacking training from Ethas Cyber Security Hub, Chhatrapati Sambhajinagar.

It highlights hands-on experience in web application security, penetration testing, vulnerability assessment, and vulnerability management, along with the tools and vulnerability classes the author has worked with. The design draws on terminals, Matrix-style code rain and neon-on-dark interfaces, so the site feels like the field it represents.

> *"Understanding how attacks work is the first step toward building stronger defenses."*

## Features

- **10-second hacker boot intro** with a terminal log, falling code rain and an "ACCESS GRANTED" reveal of the name
- **Animated hero** where the name scrambles into place and the title *Penetration Tester / Ethical Hacker* types out
- **About section** covering education, training, interests and career goals
- **Toolkit section** for Nmap, Burp Suite, Metasploit Framework, John the Ripper, OWASP ZAP, Wireshark, Kali Linux and Nessus
- **Findings section** listing eight vulnerability classes discovered, with a login-protected area for documented findings
- **Featured Projects** section, currently marked *Coming Soon*
- **Downloadable resume** (PDF) available from the navigation bar and the hero section
- **Visitor registration** with strict name and email sanitising that rejects placeholder, random and disposable entries
- **Personalised greeting** using the visitor's name after registration
- **One-time follow popup** for GitHub and LinkedIn, shown once, one minute after registration, and never repeated
- **Private admin console** showing registered visitors (name, email, time) and an activity log, with CSV export
- **Login rate limiting** on protected areas: 5 wrong attempts triggers a 30-minute lockout with a live countdown
- **Contact section** with email, LinkedIn and GitHub links
- **Fully responsive** for desktop, tablet and phone, and respects reduced-motion settings

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="screenshot-intro.jpg" alt="Hacker-style boot animation with a terminal log and code rain"><br><sub><b>Boot intro</b> - terminal log over code rain</sub></td>
    <td width="50%"><img src="screenshot-access-granted.jpg" alt="Access granted screen revealing the name Krushna Chavan"><br><sub><b>Access granted</b> - the name reveal that ends the intro</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="screenshot-register.jpg" alt="Visitor registration form asking for name and email"><br><sub><b>Visitor registration</b> - sanitised name and email</sub></td>
    <td width="50%"><img src="screenshot-popup.jpg" alt="Follow popup with GitHub and LinkedIn profile cards"><br><sub><b>Follow popup</b> - shown once per visitor</sub></td>
  </tr>
</table>

### About

<p align="center">
  <img src="screenshot-about.jpg" alt="About section with education, training and a network graph illustration" width="100%">
</p>

### Toolkit

<p align="center">
  <img src="screenshot-toolkit.jpg" alt="Toolkit section with cards for eight security tools" width="100%">
</p>

### Findings

<p align="center">
  <img src="screenshot-findings.jpg" alt="Findings section listing eight discovered vulnerability types with an Explore my findings button" width="100%">
</p>

<table>
  <tr>
    <td width="50%"><img src="screenshot-vault.jpg" alt="Login panel protecting the findings area"><br><sub><b>Findings vault</b> - login required, rate limited</sub></td>
    <td width="50%"><img src="screenshot-projects.jpg" alt="Featured Projects section showing Coming Soon"><br><sub><b>Featured Projects</b> - coming soon</sub></td>
  </tr>
</table>

### Contact

<p align="center">
  <img src="screenshot-contact.jpg" alt="Contact section with email, LinkedIn and GitHub cards" width="100%">
</p>

### Mobile

<p align="center">
  <img src="screenshot-mobile.jpg" alt="Mobile view of the home page" width="320">
</p>

## Tech Stack

| Area | Technology |
|---|---|
| Markup | HTML5 |
| Styling | CSS3 (custom properties, grid, keyframe animations) |
| Logic | Vanilla JavaScript (ES modules), no frameworks, no build step |
| Effects | Canvas 2D code rain, CSS glitch and scroll-reveal effects |
| Encryption | Web Crypto API (PBKDF2 + AES-GCM) |
| Hosting | GitHub Pages |
| Visitor storage (optional) | Firebase Firestore and Authentication |
| Fonts | Space Grotesk and JetBrains Mono (Google Fonts) |

## Project Structure

```
.
├── index.html          # Page markup and all sections
├── style.css           # Theme, layout and animations
├── app.js              # Intro, registration, popup, admin and protected areas
├── validators.js       # Name and email sanitising / fake-data detection
├── storage.js          # Storage layer (Firebase or browser-local fallback)
├── config.js           # Site settings: links, timings, Firebase keys
├── firestore.rules     # Firestore security rules
├── resume.pdf          # Downloadable resume
├── *.svg               # Illustrations, logo and favicon
├── screenshot-*.jpg    # Images used in this README
└── .nojekyll           # Tells GitHub Pages to serve files as-is
```

## Run Locally

The site uses ES modules, so it has to be served over HTTP. Opening `index.html` directly will not work.

```bash
git clone https://github.com/krushna8806/krushnav2.git
cd krushnav2
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Deployment

1. Push the files to the root of the repository.
2. Open **Settings → Pages**.
3. Set **Source** to *Deploy from a branch*, choose branch **main** and folder **/ (root)**.
4. The site goes live within a few minutes.

## Configuration

Everything that normally changes lives in `config.js`: social links, the resume file name, intro length, popup delay, the login attempt limit and lockout time, and the optional Firebase connection.

**Updating the resume:** upload a new `resume.pdf` to the repository root with the same file name. Only someone signed in to the repository owner's GitHub account can change it.

**Shared visitor log (optional):** GitHub Pages cannot store data on its own. Without a database the site runs in local mode, where everything works but the admin console only shows data saved in that one browser. To collect visitors from every device, create a free Firebase project, publish `firestore.rules`, create an admin user in Firebase Authentication, and fill in the `firebase` block in `config.js`.

## Security Notes

A static site has no server, so some limits apply:

- **Client-side lockouts.** Login attempt limits are stored in the visitor's browser. They stop casual guessing, but a determined user can reset them. Real protection for stored data comes from the Firestore rules and Firebase Authentication.
- **Email validation** blocks fake, disposable and mistyped addresses, but cannot prove an inbox exists without sending a message to it.
- **Protected resource.** The link behind the findings login is stored encrypted instead of in plain text. Its real access control is the sharing setting of the resource itself.
- **Firebase keys** in `config.js` are public identifiers, not secrets. Access is enforced by the security rules.
- Visitor names and emails are collected only so the site owner can see who visited. Nothing is sold or shared.

## Contact

- **Email:** [krushnachavan8806@gmail.com](mailto:krushnachavan8806@gmail.com)
- **LinkedIn:** [krushna-chavan](https://www.linkedin.com/in/krushna-chavan-19ba82446/)
- **GitHub:** [@krushna8806](https://github.com/krushna8806)

## License

All rights reserved. © 2026 Krushna Chavan. Please do not copy or redistribute the content, text or artwork without permission.
