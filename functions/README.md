# Deploying the RSS News Feed Proxy

The news feed uses free, public RSS feeds—no API keys needed!

---

## How it Works

- Aggregates multiple RSS feeds (Google News, NASA, specialty sites) by user interest.
- Returns unified, normalized news articles.

---

## Deployment

1. **Install dependencies:**
   ```bash
   cd functions
   npm install
   ```

2. **Deploy:**
   ```bash
   firebase deploy --only functions,hosting
   ```

3. **Usage:**
   ```
   /api/news?interest=Programming&page_size=20
   ```

---

## Features

- No API keys required
- No rate limits
- 10-minute caching
- 60+ interests supported
- Automatic fallback to demo articles

---

## API Parameters

- `interest` (required): e.g., "Programming", "Art", "Basketball"
- `page_size` (optional): Number of articles (default: 20)

---

## Adding More RSS Feeds

Edit the `INTEREST_FEEDS` object in `index.js` to add more sources.
