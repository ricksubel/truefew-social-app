# TrueFew — Social Media App

**Slogan:** *small circle. BIG VIBE!*

A clean, responsive social media application where users connect over shared interests. Built with HTML, CSS, vanilla JavaScript, Bootstrap 5, and Firebase.

[View Demo](https://truefew-social-app.web.app) | [Setup Guide](CONFIG.md)

---

## ✨ Features

### Core Functionality
- 👤 **User Profiles** - Create profiles with avatar, location, and 5+ interests from 50 options
- 🔐 **Email Authentication** - Secure sign-up and login with Firebase
- 📝 **Rich Posts** - Share text, photos (with crop editor), YouTube/Vimeo videos, and Spotify/Apple Music
- ❤️ **Social Interactions** - Like, comment, and share posts with original post attachments
- 👥 **Profile Viewing** - Browse user profiles with access controls (sign-in required for posts)
- 🔒 **Author-Only Editing** - Edit and delete privileges restricted to post authors

### Personalized Experience
- 📰 **Interest-Based News** - 100+ curated articles filtered by your interests (powered by NewsAPI)
- 🤝 **Smart Suggestions** - Friend recommendations based on shared interests
- 🎯 **Click-to-View Profiles** - Interactive user cards throughout the app
- 🎨 **Beautiful UI** - Custom color palette with 40% opacity background in demo mode

### Design
- 📱 Fully responsive (mobile-optimized)
- 🌗 Light theme with elegant background imagery
- 🎨 Custom TrueFew branding and Accent Blue theme
- 🔘 Intuitive icon-based actions (send, eye toggle for passwords)

---

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/TrueFew--Social-App.git
cd TrueFew--Social-App
```

### 2. Configure API Keys

**Firebase (Required for auth & database):**

Create `firebase-config.js` with your Firebase credentials:

```javascript
// firebase-config.js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const storage = firebase.storage();
window.firebaseServices = { db, auth, storage };
window.db = db; window.auth = auth; window.storage = storage;
```

Get credentials from: [Firebase Console](https://console.firebase.google.com/) > Project Settings > Your apps

**NewsAPI (Optional - currently uses demo articles):**

⚠️ **Note:** NewsAPI's free tier only works server-side. Browser requests require a paid plan. The app automatically falls back to demo articles.

For live news in production, you'll need to:
1. Create a backend API proxy (serverless function)
2. Call NewsAPI from the server
3. Return articles to the frontend

Current setup uses intelligent demo articles that refresh and vary by interest.

### 3. Run Locally
```bash
# Option 1: Python
python3 -m http.server 8000

# Option 2: Node.js
npx http-server -p 8000

# Then open: http://localhost:8000
```

### 4. Try Demo Mode
Click **"View Demo"** on the landing page to explore features without signing up!

---

## 📂 Project Structure

```
TrueFew--Social App/
├── index.html              # Main application
├── app.js                  # Core app logic
├── style.css               # Custom styles
├── firebase-auth.js        # Auth & database functions
├── firebase-config.js      # Firebase config (gitignored - create from README)
├── news-feed.js            # News API config (gitignored - create from README)
├── Assets/                 # Images and logos
├── .gitignore              # Protects sensitive files
├── .firebaserc             # Firebase project config
├── firebase.json           # Hosting config
└── README.md               # Documentation
```

**Sensitive files are gitignored** - Create `firebase-config.js` and `news-feed.js` using examples above.

---

## 🛠️ Tech Stack

- **Frontend:** Vanilla JavaScript, Bootstrap 5.3, Bootstrap Icons
- **Backend:** Firebase (Auth, Firestore, Storage)
- **APIs:** NewsAPI for real-time news
- **Tools:** Cropper.js for image editing

No frameworks, no build tools - just clean, modern JavaScript.

---

## 🔐 Security

- ✅ API keys stored in gitignored files
- ✅ Firebase security rules enforce authentication
- ✅ Email verification on sign-up
- ✅ Author-only edit/delete permissions
- ✅ Template files provided for safe sharing

**For production:** Use environment variables and consider a backend proxy for API keys.

---

## 🎯 Key Features in Detail

### Profile System
- View your own profile or browse other users
- Age calculated from date of birth
- Interest badges displayed on profiles
- Posts only visible to signed-in users

### Post Sharing
- Shared posts appear as attachments (not duplicates)
- Original post displays in a styled card within the share
- Author attribution preserved

### Interest-Based News
- Live news powered by NewsAPI (or demo articles)
- Filter by specific interests with one click
- Globe icon for "All" filter
- Auto-refresh every 10 minutes

### UI Polish
- Send icons instead of "Post" text
- Eye toggle for password visibility
- Accent Blue badges for counters
- Hover effects on clickable profiles
- 40% background opacity in demo mode (100% on landing)

---

## 📱 Demo Mode

Test all features without creating an account:
- Demo user: Alex River
- 2 sample posts (image + video)
- 4 suggested friends
- 120 news articles across 8 interests

Perfect for showcasing or development!

---

## 🚀 Deployment

### Vercel (Recommended)
```bash
npm i -g vercel
vercel
```

### Netlify
Drag and drop your folder to [Netlify Drop](https://app.netlify.com/drop)

### Firebase Hosting
```bash
npm i -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

**Important:** Set up environment variables in your deployment platform for API keys.

---

## 🐛 Troubleshooting

**Firebase not working?**
- Ensure `firebase-config.js` exists (create from example above)
- Enable Email/Password auth in Firebase Console
- Check browser console for specific errors

**News showing demo articles?**
- This is normal without a NewsAPI key
- Get a free key at [newsapi.org](https://newsapi.org)
- Create `news-feed.js` with your key (see example above)

---

## 🎨 Color Palette

```css
--tf-text-dark: #0C2340      /* Navy Blue */
--tf-accent-blue: #3F8A91    /* Primary Accent */
--tf-accent-orange: #F07A2F  /* Secondary Accent */
--tf-success: #5CB885        /* Success Green */
--tf-white: #FFFFFF          /* White */
```

---

## 📄 License

Educational project - free to use and modify.

---

**Built with ❤️ by Rick Subel**

*small circle. BIG VIBE!* 🎉
