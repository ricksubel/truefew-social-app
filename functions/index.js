const functions = require('firebase-functions');
const fetch = require('node-fetch');

// Use functions config to store the currents api key: `firebase functions:config:set currents.key="<KEY>"`
const CURRENTS_KEY = functions.config().currents?.key || '';
const BASE_URL = 'https://api.currentsapi.services/v1';

exports.newsProxy = functions.https.onRequest(async (req, res) => {
  // Basic CORS
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).send('');

  if (!CURRENTS_KEY) {
    return res.status(500).json({ error: 'Currents API key not configured on server.' });
  }

  const { keywords = '', language = 'en', page_size = 20 } = req.query;

  try {
    const url = `${BASE_URL}/search?` + new URLSearchParams({ keywords, language, apiKey: CURRENTS_KEY, page_size });
    const r = await fetch(url);
    const json = await r.json();
    return res.status(r.status).json(json);
  } catch (err) {
    console.error('newsProxy error', err);
    return res.status(500).json({ error: 'proxy error' });
  }
});
