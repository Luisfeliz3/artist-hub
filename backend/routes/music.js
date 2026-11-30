const express = require('express');
const axios = require('axios');
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');

const router = express.Router();
let spotifyToken;
let tokenRequest;
const appleCache = new Map();

const spotifyConfigured = () => Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);

async function getSpotifyToken() {
  if (!spotifyConfigured()) {
    const error = new Error('Spotify catalog search needs a backend client ID and secret. Spotify link players are available now.');
    error.status = 503;
    error.code = 'SPOTIFY_NOT_CONFIGURED';
    throw error;
  }
  if (spotifyToken && spotifyToken.expires > Date.now()) return spotifyToken.value;
  if (!tokenRequest) {
    tokenRequest = axios.post('https://accounts.spotify.com/api/token',
      new URLSearchParams({ grant_type: 'client_credentials' }).toString(), {
        timeout: 10000,
        headers: {
          Authorization: 'Basic ' + Buffer.from(process.env.SPOTIFY_CLIENT_ID + ':' + process.env.SPOTIFY_CLIENT_SECRET).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }).then(response => {
        spotifyToken = {
          value: response.data.access_token,
          expires: Date.now() + Math.max(0, response.data.expires_in - 60) * 1000,
        };
        return spotifyToken.value;
      }).finally(() => { tokenRequest = null; });
  }
  return tokenRequest;
}

async function spotifyGet(path, params) {
  const token = await getSpotifyToken();
  try {
    const response = await axios.get('https://api.spotify.com/v1/' + path, {
      params, timeout: 10000, headers: { Authorization: 'Bearer ' + token },
    });
    return response.data;
  } catch (error) {
    if (error.response?.status === 401) spotifyToken = null;
    throw error;
  }
}

function catalogError(res, error, provider) {
  if (error.code === 'SPOTIFY_NOT_CONFIGURED') {
    return res.status(503).json({ code: error.code, message: error.message });
  }
  if (error.response?.status === 429) {
    const retryAfter = error.response.headers?.['retry-after'];
    if (retryAfter) res.set('Retry-After', String(retryAfter));
    return res.status(429).json({ message: provider + ' is busy. Please wait a moment and try again.' });
  }
  return res.status(502).json({
    message: provider + ' could not be reached. Please try again.',
  });
}

function searchTerm(req, res, next) {
  const value = req.query.query ?? req.query.q;
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 100) {
    return res.status(400).json({ message: 'Enter an artist, album, or song of 1–100 characters.' });
  }
  req.musicQuery = value.trim();
  return next();
}

async function artistCatalog(id) {
  const [artist, albums, topTracks] = await Promise.all([
    spotifyGet('artists/' + id),
    spotifyGet('artists/' + id + '/albums', { include_groups: 'album,single', market: 'US', limit: 10 }),
    spotifyGet('artists/' + id + '/top-tracks', { market: 'US' }).catch(error => {
      // This endpoint is unavailable to some Spotify app access modes.
      if ([403, 404].includes(error.response?.status)) return { tracks: [], available: false };
      throw error;
    }),
  ]);
  return { artist, topTracks, albums };
}

router.get('/status', (req, res) => {
  res.json({ spotify: { catalogSearch: spotifyConfigured(), embeds: true }, itunes: { catalogSearch: true } });
});

router.get('/spotify/featured', async (req, res) => {
  try {
    const artist = await User.findOne({
      role: 'artist', isActive: { $ne: false }, 'socialLinks.spotify': /open\.spotify\.com\/artist\//,
    }).select('socialLinks.spotify').lean();
    const id = process.env.SPOTIFY_FEATURED_ARTIST_ID || artist?.socialLinks?.spotify?.match(/artist\/([a-zA-Z0-9]{22})/)?.[1];
    if (!id || !/^[a-zA-Z0-9]{22}$/.test(id)) {
      return res.status(404).json({ message: 'No featured Spotify artist is connected yet.' });
    }
    return res.json(await artistCatalog(id));
  } catch (error) {
    return catalogError(res, error, 'Spotify');
  }
});

router.get('/spotify/artist/:id', async (req, res) => {
  if (!/^[a-zA-Z0-9]{22}$/.test(req.params.id)) return res.status(400).json({ message: 'Invalid Spotify artist ID.' });
  try {
    return res.json(await artistCatalog(req.params.id));
  } catch (error) {
    return catalogError(res, error, 'Spotify');
  }
});

router.get('/search', searchTerm, async (req, res) => {
  const type = req.query.type || 'artist';
  const allowedTypes = ['artist', 'album', 'track', 'playlist', 'show', 'episode', 'audiobook'];
  if (typeof type !== 'string' || !type.split(',').every(item => allowedTypes.includes(item))) {
    return res.status(400).json({ message: 'Choose a supported Spotify search type.' });
  }
  try {
    return res.json(await spotifyGet('search', { q: req.musicQuery, type, limit: 10, market: 'US' }));
  } catch (error) {
    return catalogError(res, error, 'Spotify');
  }
});

router.get('/itunes/search', searchTerm, async (req, res) => {
  const kind = req.query.kind || 'song';
  if (!['song', 'album'].includes(kind)) return res.status(400).json({ message: 'Choose songs or albums.' });
  const key = kind + ':' + req.musicQuery.toLowerCase();
  try {
    const cached = appleCache.get(key);
    if (cached && cached.expires > Date.now()) return res.json(cached.data);
    const response = await axios.get('https://itunes.apple.com/search', {
      params: { term: req.musicQuery, media: 'music', entity: kind, country: 'US', limit: 8 },
      timeout: 12000,
    });
    if (!Array.isArray(response.data.results)) throw new Error('Invalid iTunes response');
    const data = {
      provider: 'itunes', query: req.musicQuery, kind,
      results: response.data.results.map(item => ({
        id: String(item.trackId || item.collectionId),
        title: item.trackName || item.collectionName,
        artist: item.artistName,
        album: item.collectionName,
        image: item.artworkUrl100 || '',
        url: item.trackViewUrl || item.collectionViewUrl,
        previewUrl: item.previewUrl || null,
        releaseDate: item.releaseDate,
        explicit: item.trackExplicitness === 'explicit' || item.collectionExplicitness === 'explicit',
      })),
    };
    if (appleCache.size >= 50) appleCache.delete(appleCache.keys().next().value);
    appleCache.set(key, { expires: Date.now() + 5 * 60000, data });
    res.set('Cache-Control', 'public, max-age=60');
    return res.json(data);
  } catch (error) {
    return catalogError(res, error, 'Apple Music / iTunes');
  }
});

router.get('/artist/:artistId/products', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.artistId)) return res.status(400).json({ message: 'Invalid artist ID.' });
  try {
    const products = await Product.find({
      artist: req.params.artistId, isActive: { $ne: false }, category: { $in: ['music', 'digital'] },
    }).populate('artist', 'username profileImage');
    return res.json(products);
  } catch {
    return res.status(500).json({ message: 'Could not load artist releases.' });
  }
});

module.exports = router;
