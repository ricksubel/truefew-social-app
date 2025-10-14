// Real-time News Feed Integration for TrueFew
// Uses Currents API (currentsapi.services) for fetching news articles based on user interests

const NewsFeed = {
  // Get your free API key at: https://currentsapi.services/en/register
  // Free tier: 600 requests/day (plenty for personal use)
  API_KEY: 'MdDM21wyOjxGsml45I6W4XVlchiyxERMIA-W4wRlzaQ_lwAe', // Currents API key
  BASE_URL: 'https://api.currentsapi.services/v1',

  // Map user interests to news topics/keywords
  interestToQuery: {
    'Art': 'art painting sculpture',
    'Animation': 'animation anime cartoon',
    'Architecture': 'architecture building design',
    'Astronomy': 'astronomy space nasa',
    'Backpacking': 'backpacking hiking travel',
    'Baking': 'baking pastry bread',
    'Basketball': 'basketball nba',
    'Books': 'books literature reading',
    'Camping': 'camping outdoor adventure',
    'Cars': 'cars automotive vehicles',
    'Chess': 'chess',
    'Climbing': 'climbing mountaineering',
    'Coffee': 'coffee cafe espresso',
    'Cooking': 'cooking recipes culinary',
    'Cycling': 'cycling biking',
    'Design': 'design graphic UX',
    'DIY': 'DIY crafts handmade',
    'Drawing': 'drawing illustration sketching',
    'Entrepreneurship': 'entrepreneurship startup business',
    'Fashion': 'fashion style clothing',
    'Film': 'film cinema movies',
    'Fitness': 'fitness workout exercise',
    'Gardening': 'gardening plants horticulture',
    'Gaming': 'gaming esports videogames',
    'Guitar': 'guitar guitarist',
    'Hiking': 'hiking trails mountains',
    'History': 'history historical',
    'Home Studio': 'home studio music production',
    'Investing': 'investing stocks finance',
    'Jazz': 'jazz music',
    'Journalism': 'journalism media news',
    'Mindfulness': 'mindfulness meditation wellness',
    'Minimalism': 'minimalism minimalist lifestyle',
    'Music Production': 'music production audio engineering',
    'Nutrition': 'nutrition healthy eating diet',
    'Photography': 'photography camera photo',
    'Piano': 'piano pianist',
    'Podcasts': 'podcasts podcast',
    'Poetry': 'poetry poems poets',
    'Programming': 'programming coding software',
    'Puzzles': 'puzzles brain teasers',
    'Robotics': 'robotics robots AI',
    'Running': 'running marathon jogging',
    'Sci‑Fi': 'science fiction scifi',
    'Skateboarding': 'skateboarding skate',
    'Sneakers': 'sneakers shoes footwear',
    'Soccer': 'soccer football',
    'Street Art': 'street art graffiti murals',
    'Swimming': 'swimming swim',
    'Theatre': 'theatre theater plays'
  },

  // Fetch news articles for a specific interest
  async fetchByInterest(interest, pageSize = 20) {
    const query = this.interestToQuery[interest] || interest;

    // If API key isn't configured, avoid external requests and use the demo generator
    if (!this.API_KEY) {
      console.info('Currents API key not configured — using demo news feed.');
      console.info('Get your free API key at: https://currentsapi.services/en/register');
      return this.generateDemoArticles([interest]);
    }

    try {
      // Currents API uses /search endpoint for keyword searches
      const url = `${this.BASE_URL}/search?` + new URLSearchParams({
        keywords: query,
        language: 'en',
        apiKey: this.API_KEY
      });

      const response = await fetch(url);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          console.warn('Invalid Currents API key — using demo feed.');
          console.info('Get your free API key at: https://currentsapi.services/en/register');
          return this.generateDemoArticles([interest]);
        }
        if (response.status === 429) {
          console.warn('Currents API rate limit exceeded — using demo feed.');
          return this.generateDemoArticles([interest]);
        }
        console.error('Currents API error:', response.status);
        return this.generateDemoArticles([interest]);
      }

      const data = await response.json();

      // Currents API returns 'news' array instead of 'articles'
      if (!data.news || data.news.length === 0) {
        console.info(`No news found for "${interest}" — using demo articles.`);
        return this.generateDemoArticles([interest]);
      }

      // Map Currents API response to our format
      return data.news.slice(0, pageSize).map(article => ({
        id: article.id || article.url,
        title: article.title,
        source: article.author || 'Unknown Source',
        url: article.url,
        time: new Date(article.published).getTime(),
        tag: interest,
        image: article.image !== 'None' ? article.image : null,
        description: article.description
      }));
    } catch (error) {
      console.error('Error fetching news:', error);
      return this.generateDemoArticles([interest]);
    }
  },

  // Fetch news for all user interests
  async fetchAllInterests(interests) {
    const articlesPerInterest = Math.ceil(100 / interests.length);

    const promises = interests.map(interest =>
      this.fetchByInterest(interest, articlesPerInterest)
    );

    const results = await Promise.all(promises);
    const allArticles = results.flat();

    // Sort by time (newest first)
    allArticles.sort((a, b) => b.time - a.time);

    return allArticles.slice(0, 120); // Keep max 120 articles
  },

  // Alternative: Use free RSS feeds if API key not available
  async fetchFromRSS(interests) {
    // This is a fallback that uses a CORS proxy + RSS feeds
    // For production, implement this on your backend
    console.warn('Using demo news feed. Configure Currents API for real articles.');
    return this.generateDemoArticles(interests);
  },

  // Generate demo articles (fallback)
  generateDemoArticles(interests) {
    const articles = [];
    const sources = ["HobbyWire","Daily Beat","Creative Times","Endurance Now","Frame & Focus","Bean & Bloom","Reel Talk","Insight Hub"];
    let id = 1;

    // Accent color for demo articles (orange)
    const accentColor = '#FF7F2A'; // TrueFew Accent Orange

    // More specific, realistic demo titles by interest
    const titleTemplates = {
      'Art': ["Exploring Modern Art Movements", "Interview with a Local Painter", "Gallery Opening Highlights"],
      'Animation': ["Behind the Scenes of Popular Anime", "How Animation Studios Innovate", "Top Animated Films of the Year"],
      'Architecture': ["Sustainable Building Trends", "Iconic Structures Around the World", "Meet the Architect: Q&A"],
      'Astronomy': ["Latest Discoveries in Space", "Stargazing Tips for Beginners", "NASA's Upcoming Missions"],
      'Backpacking': ["Best Backpacking Routes in 2025", "Gear Reviews for Adventurers", "Solo Travel Safety Guide"],
      'Baking': ["Sourdough Techniques from Experts", "Creative Pastry Recipes", "Baking for Beginners: Tips"],
      'Basketball': ["NBA Playoff Analysis", "Rising Stars to Watch", "Training Drills for Guards"],
      'Books': ["Must-Read Novels This Fall", "Author Spotlight: Interviews", "Book Club Picks of the Month"],
      'Camping': ["Top Campsites in North America", "Essential Camping Gear Guide", "Campfire Cooking Recipes"],
      'Cars': ["Electric Cars: What's Next?", "Classic Car Restoration Stories", "Auto Industry Innovations"],
      'Chess': ["Grandmaster Strategies Explained", "Chess Tournament Recap", "Improving Your Endgame"],
      'Climbing': ["Climbing Hotspots Worldwide", "Gear Reviews for Climbers", "Safety Tips for Beginners"],
      'Coffee': ["Best Coffee Shops in Your City", "Home Brewing Techniques", "Interview with a Barista"],
      'Cooking': ["Healthy Weeknight Dinners", "Chef Secrets Revealed", "Global Cuisine Trends"],
      'Cycling': ["Tour de France Highlights", "Urban Cycling Safety", "Bike Maintenance 101"],
      'Design': ["UI/UX Trends in 2025", "Design Portfolio Tips", "Creative Process Insights"],
      'DIY': ["Weekend DIY Projects", "Upcycling Ideas for Home", "Tool Reviews for Makers"],
      'Drawing': ["Sketching Techniques for Beginners", "Digital Drawing Tools Compared", "Artist Inspiration Stories"],
      'Entrepreneurship': ["Startup Success Stories", "Funding Tips for Founders", "Market Trends to Watch"],
      'Fashion': ["Fall Fashion Trends", "Designer Interviews", "Sustainable Style Guide"],
      'Film': ["Film Festival Recap", "Director's Cut: Interviews", "Cinematography Techniques"],
      'Fitness': ["HIIT Workouts Explained", "Fitness Tech Innovations", "Nutrition for Athletes"],
      'Gardening': ["Urban Gardening Tips", "Seasonal Planting Guide", "Interview with a Horticulturist"],
      'Gaming': ["Top Games Released This Month", "Esports Tournament Results", "Game Developer Insights"],
      'Guitar': ["Guitar Gear Reviews", "Learning Chords Fast", "Famous Guitarists' Stories"],
      'Hiking': ["Best Hiking Trails in the US", "Safety Tips for Hikers", "Trail Gear Essentials"],
      'History': ["Historical Events Revisited", "Museum Exhibit Reviews", "Interview with a Historian"],
      'Home Studio': ["Home Studio Setup Guide", "Recording Tips for Musicians", "Studio Gear Reviews"],
      'Investing': ["Stock Market Analysis", "Beginner Investing Tips", "Interview with a Financial Advisor"],
      'Jazz': ["Jazz Festival Highlights", "Legendary Jazz Musicians", "Improvisation Techniques"],
      'Journalism': ["Media Ethics in 2025", "Spotlight on Investigative Journalism", "Interview with a Reporter"],
      'Mindfulness': ["Meditation Practices for Stress", "Mindfulness Apps Reviewed", "Wellness Retreats"],
      'Minimalism': ["Minimalist Living Spaces", "Decluttering Tips", "Minimalism in Design"],
      'Music Production': ["Music Production Software Guide", "Mixing Tips from Pros", "Studio Tour: Inside the Process"],
      'Nutrition': ["Superfoods to Try", "Meal Planning for Health", "Interview with a Nutritionist"],
      'Photography': ["Landscape Photography Tips", "Camera Gear Reviews", "Interview with a Photographer"],
      'Piano': ["Learning Piano as an Adult", "Famous Pianists' Stories", "Piano Technique Tips"],
      'Podcasts': ["Top Podcasts of 2025", "How to Start a Podcast", "Interview with a Podcaster"],
      'Poetry': ["Poetry Slam Recap", "Writing Tips for Poets", "Interview with a Poet"],
      'Programming': ["AI Trends in Software", "Coding Bootcamp Reviews", "Interview with a Developer"],
      'Puzzles': ["Brain Teaser Solutions", "Puzzle Competitions", "Interview with a Puzzle Creator"],
      'Robotics': ["Robotics in Everyday Life", "Latest AI Innovations", "Interview with a Roboticist"],
      'Running': ["Marathon Training Guide", "Best Running Shoes Reviewed", "Interview with a Coach"],
      'Sci‑Fi': ["Sci-Fi Book Releases", "Movie Adaptations", "Interview with an Author"],
      'Skateboarding': ["Skateboarding Tricks Explained", "Pro Skater Interviews", "Best Skate Parks"],
      'Sneakers': ["Sneaker Release Calendar", "Collector Stories", "Sneaker Design Trends"],
      'Soccer': ["World Cup Qualifiers Update", "Player Profiles", "Soccer Gear Reviews"],
      'Street Art': ["Street Art Festivals", "Interview with a Muralist", "Graffiti Techniques"],
      'Swimming': ["Swim Training Tips", "Olympic Swimmers to Watch", "Gear for Swimmers"],
      'Theatre': ["Broadway Show Reviews", "Interview with a Playwright", "Theatre Production Tips"]
    };

    for (let i = 0; i < 120; i++) {
      const tag = interests[i % interests.length];
      const url = `/DemoProfile/article/${id}`;
      // Pick a random template for the interest, fallback to generic
      const templates = titleTemplates[tag] || [tag + " News Update", tag + " Insights", tag + " Trends"];
      const title = templates[Math.floor(Math.random() * templates.length)];
      articles.push({
        id: `demo-${id++}`,
        title,
        source: sources[i % sources.length],
        url,
        time: Date.now() - (i * 3600 * 1000),
        tag,
        accent: accentColor
      });
    }

    return articles;
  },

  // Auto-refresh news every 10 minutes
  startAutoRefresh(interests, callback) {
    const refresh = async () => {
      let articles;
      if (this.API_KEY) {
        articles = await this.fetchAllInterests(interests);
      } else {
        articles = this.generateDemoArticles(interests);
      }
      callback(articles);
    };

    // Initial load
    refresh();

    // Refresh every 10 minutes
    return setInterval(refresh, 10 * 60 * 1000);
  }
};

// Export for use in app.js
window.NewsFeed = NewsFeed;
