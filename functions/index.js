/**
 * TrueFew Social App — RSS News Aggregator Function
 * -------------------------------------------------
 * This Cloud Function proxies and aggregates RSS feeds for user interests.
 * - Accepts ?interest= and ?page_size= query params
 * - Maps interests to curated RSS feeds (Google News, ArtForum, NASA, etc.)
 * - Fetches, parses, normalizes, and caches articles (10 min TTL)
 * - Returns JSON: { news: [ { id, title, description, url, author, published, image } ] }
 * - CORS restricted to production and local dev origins
 * - No API keys required; all feeds are public
 *
 * Usage: /api/news?interest=Design&page_size=10
 */
const functions = require('firebase-functions');
const Parser = require('rss-parser');
const parser = new Parser({ timeout: 10000, headers: { 'User-Agent': 'TrueFew-Social-App/1.0' } });

// ...existing code...

// -------------------- CACHE CONFIG --------------------
// Simple in-memory cache to reduce calls to the RSS feeds
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes (RSS feeds update slowly)
const cache = new Map();

// -------------------- FEED MAPPING --------------------
// Map of interests to relevant RSS feeds
// Each interest has multiple feeds for better coverage
const INTEREST_FEEDS = {
  'Art': [
    'https://news.google.com/rss/search?q=art+painting+sculpture&hl=en-US&gl=US&ceid=US:en',
    'https://www.artforum.com/news.rss'
  ],
  'Animation': [
    'https://news.google.com/rss/search?q=animation+anime&hl=en-US&gl=US&ceid=US:en'
  ],
  'Architecture': [
    'https://news.google.com/rss/search?q=architecture+design&hl=en-US&gl=US&ceid=US:en'
  ],
  // ...feeds continue below...
  'Basketball': [
    'https://news.google.com/rss/search?q=basketball+NBA&hl=en-US&gl=US&ceid=US:en'
  ],
  'Books': [
    'https://news.google.com/rss/search?q=books+literature&hl=en-US&gl=US&ceid=US:en'
  ],
  'Camping': [
    'https://news.google.com/rss/search?q=camping+outdoor&hl=en-US&gl=US&ceid=US:en'
  ],
  'Cars': [
    'https://news.google.com/rss/search?q=cars+automotive&hl=en-US&gl=US&ceid=US:en'
  ],
  'Chess': [
    'https://news.google.com/rss/search?q=chess&hl=en-US&gl=US&ceid=US:en'
  ],
  'Climbing': [
    'https://news.google.com/rss/search?q=climbing+mountaineering&hl=en-US&gl=US&ceid=US:en'
  ],
  'Coffee': [
    'https://news.google.com/rss/search?q=coffee+cafe&hl=en-US&gl=US&ceid=US:en'
  ],
  'Cooking': [
    'https://news.google.com/rss/search?q=cooking+recipes&hl=en-US&gl=US&ceid=US:en'
  ],
  'Cycling': [
    'https://news.google.com/rss/search?q=cycling+biking&hl=en-US&gl=US&ceid=US:en'
  ],
  'Design': [
    'https://news.google.com/rss/search?q=design+UX+UI&hl=en-US&gl=US&ceid=US:en'
  ],
  'DIY': [
    'https://news.google.com/rss/search?q=DIY+crafts&hl=en-US&gl=US&ceid=US:en'
  ],
  'Drawing': [
    'https://news.google.com/rss/search?q=drawing+illustration&hl=en-US&gl=US&ceid=US:en'
  ],
  'Entrepreneurship': [
    'https://news.google.com/rss/search?q=entrepreneurship+startup&hl=en-US&gl=US&ceid=US:en'
  ],
  'Fashion': [
    'https://news.google.com/rss/search?q=fashion+style&hl=en-US&gl=US&ceid=US:en'
  ],
  'Film': [
    'https://news.google.com/rss/search?q=film+cinema+movies&hl=en-US&gl=US&ceid=US:en'
  ],
  'Fitness': [
    'https://news.google.com/rss/search?q=fitness+workout&hl=en-US&gl=US&ceid=US:en'
  ],
  'Gardening': [
    'https://news.google.com/rss/search?q=gardening+plants&hl=en-US&gl=US&ceid=US:en'
  ],
  'Gaming': [
    'https://news.google.com/rss/search?q=gaming+videogames&hl=en-US&gl=US&ceid=US:en'
  ],
  'Guitar': [
    'https://news.google.com/rss/search?q=guitar+guitarist&hl=en-US&gl=US&ceid=US:en'
  ],
  'Hiking': [
    'https://news.google.com/rss/search?q=hiking+trails&hl=en-US&gl=US&ceid=US:en'
  ],
  'History': [
    'https://news.google.com/rss/search?q=history+historical&hl=en-US&gl=US&ceid=US:en'
  ],
  'Home Studio': [
    'https://news.google.com/rss/search?q=home+studio+music+production&hl=en-US&gl=US&ceid=US:en'
  ],
  'Investing': [
    'https://news.google.com/rss/search?q=investing+stocks&hl=en-US&gl=US&ceid=US:en'
  ],
  'Jazz': [
    'https://news.google.com/rss/search?q=jazz+music&hl=en-US&gl=US&ceid=US:en'
  ],
  'Journalism': [
    'https://news.google.com/rss/search?q=journalism+media&hl=en-US&gl=US&ceid=US:en'
  ],
  'Mindfulness': [
    'https://news.google.com/rss/search?q=mindfulness+meditation&hl=en-US&gl=US&ceid=US:en'
  ],
  'Minimalism': [
    'https://news.google.com/rss/search?q=minimalism+lifestyle&hl=en-US&gl=US&ceid=US:en'
  ],
  'Music Production': [
    'https://news.google.com/rss/search?q=music+production&hl=en-US&gl=US&ceid=US:en'
  ],
  'Nutrition': [
    'https://news.google.com/rss/search?q=nutrition+healthy+eating&hl=en-US&gl=US&ceid=US:en'
  ],
  'Photography': [
    'https://news.google.com/rss/search?q=photography+camera&hl=en-US&gl=US&ceid=US:en'
  ],
  'Piano': [
    'https://news.google.com/rss/search?q=piano+pianist&hl=en-US&gl=US&ceid=US:en'
  ],
  'Podcasts': [
    'https://news.google.com/rss/search?q=podcasts&hl=en-US&gl=US&ceid=US:en'
  ],
  'Poetry': [
    'https://news.google.com/rss/search?q=poetry+poems&hl=en-US&gl=US&ceid=US:en'
  ],
  'Programming': [
    'https://news.google.com/rss/search?q=programming+coding+software&hl=en-US&gl=US&ceid=US:en'
  ],
  'Puzzles': [
    'https://news.google.com/rss/search?q=puzzles+brain+teasers&hl=en-US&gl=US&ceid=US:en'
  ],
  'Robotics': [
    'https://news.google.com/rss/search?q=robotics+AI&hl=en-US&gl=US&ceid=US:en'
  ],
  'Running': [
    'https://news.google.com/rss/search?q=running+marathon&hl=en-US&gl=US&ceid=US:en'
  ],
  'Sci‑Fi': [
    'https://news.google.com/rss/search?q=science+fiction&hl=en-US&gl=US&ceid=US:en'
  ],
  'Skateboarding': [
    'https://news.google.com/rss/search?q=skateboarding&hl=en-US&gl=US&ceid=US:en'
  ],
  'Sneakers': [
    'https://news.google.com/rss/search?q=sneakers+shoes&hl=en-US&gl=US&ceid=US:en'
  ],
  'Soccer': [
    'https://news.google.com/rss/search?q=soccer+football&hl=en-US&gl=US&ceid=US:en'
  ],
  'Street Art': [
    'https://news.google.com/rss/search?q=street+art+graffiti&hl=en-US&gl=US&ceid=US:en'
  ],
  'Swimming': [
    'https://news.google.com/rss/search?q=swimming&hl=en-US&gl=US&ceid=US:en'
  ],
  'Theatre': [
    'https://news.google.com/rss/search?q=theatre+theater&hl=en-US&gl=US&ceid=US:en'
  ]
};

// Fallback: generic Google News search if interest not mapped
function getFeedsForInterest(interest) {
  if (INTEREST_FEEDS[interest]) {
    return INTEREST_FEEDS[interest];
  }
  // Fallback to generic search
  const keywords = interest.toLowerCase().replace(/\s+/g, '+');
  return [`https://news.google.com/rss/search?q=${keywords}&hl=en-US&gl=US&ceid=US:en`];
}

// -------------------- CORS CONFIG --------------------
// Allowed origins — tighten this to your production site and local dev
const ALLOWED_ORIGINS = new Set([
  'https://truefew-social-app.web.app',
  'http://localhost:5000',
  'http://127.0.0.1:5000'
]);

// -------------------- MAIN FUNCTION --------------------
exports.newsProxy = functions.runWith({ secrets: [ 'CURRENTS_KEY' ] }).https.onRequest(async (req, res) => {
  // CORS: allow only known origins; allow server-to-server requests (no Origin header)
  const origin = req.get('Origin');
  if (origin) {
    if (ALLOWED_ORIGINS.has(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
    } else {
      res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') return res.status(204).send('');
      return res.status(403).json({ error: 'Origin not allowed' });
    }
  }
  res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).send('');

  // Parse query params
  const { interest = '', page_size = '20' } = req.query;
  if (!interest) {
    return res.status(400).json({ error: 'Interest parameter required' });
  }

  try {
    // Check cache first
    const cacheKey = `${interest}-${page_size}`;
    const entry = cache.get(cacheKey);
    if (entry && Date.now() < entry.expires) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ news: entry.articles });
    }

    // Fetch RSS feeds for this interest
    const feeds = getFeedsForInterest(interest);
    const allArticles = [];

    // Fetch all feeds in parallel and normalize
    const feedPromises = feeds.map(async (feedUrl) => {
      try {
        const feed = await parser.parseURL(feedUrl);
        return feed.items || [];
      } catch (err) {
        console.error(`Error parsing feed ${feedUrl}:`, err.message);
        return [];
      }
    });
    const results = await Promise.all(feedPromises);

    // Flatten and normalize articles
    results.forEach(items => {
      items.forEach(item => {
        allArticles.push({
          id: item.guid || item.link,
          title: item.title || 'Untitled',
          description: item.contentSnippet || item.content || '',
          url: item.link,
          author: item.creator || item['dc:creator'] || 'Unknown',
          published: item.pubDate || item.isoDate || new Date().toISOString(),
          image: item.enclosure?.url || item['media:content']?.$?.url || null
        });
      });
    });

    // Sort by date (newest first)
    allArticles.sort((a, b) => new Date(b.published) - new Date(a.published));

    // Limit results
    const limitedArticles = allArticles.slice(0, parseInt(page_size));

    // Cache results
    cache.set(cacheKey, {
      expires: Date.now() + CACHE_TTL_MS,
      articles: limitedArticles
    });

    res.set('X-Cache', 'MISS');
    return res.status(200).json({ news: limitedArticles });

  } catch (err) {
    console.error('RSS proxy error', err);
    return res.status(500).json({ error: 'Failed to fetch RSS feeds', message: err.message });
  }
});
