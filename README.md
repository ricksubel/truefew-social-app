# TrueFew — Social Media App

**Slogan:** *small circle. BIG VIBE!*

A clean, responsive social media app for connecting over shared interests. Built with HTML, CSS, vanilla JS, Bootstrap 5, and Firebase.

[View Demo](https://truefew-social-app.web.app)

---

## ✨ Features

**Core:**
- User profiles with avatars, location, and 50+ interests
- Secure email authentication (Firebase)
- Rich posts: text, photos (crop editor), YouTube/Vimeo, Spotify/Apple Music
- Social interactions: like, comment, share
- Author-only editing/deletion
- Profile browsing with access controls

**Personalization:**
- Interest-based news feed (RSS aggregator, 100+ curated articles)
- Smart friend suggestions
- Interactive user cards
- Beautiful, responsive UI

---

## 🚀 Quick Start

1. **Clone the repo:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/TrueFew--Social-App.git
   cd TrueFew--SocialApp
   ```

2. **Configure Firebase:**
   - Create `firebase-config.js` with your credentials (see Firebase Console > Project Settings).
   - Example config provided in README.

3. **Run locally:**
   - Use Firebase CLI for local hosting and emulation.

---

## 📰 News Feed

- Powered by backend RSS aggregator (see `/functions`).
- No API keys required; all feeds are public.
- Supports 60+ interests.

---

## 🛠️ Tech Stack

- Frontend: HTML, CSS, JS, Bootstrap 5
- Backend: Firebase Auth, Firestore, Storage, Cloud Functions (Node.js)
- News: RSS feeds via serverless proxy

---

## 📄 License

MIT
