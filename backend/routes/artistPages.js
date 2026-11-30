const express = require('express');
const auth = require('../middleware/auth');
const ArtistPage = require('../models/ArtistPage');
const Connection = require('../models/YouTubeConnection');
const youtube = require('../services/youtube');
const router = express.Router();
// The user's first real artist, confirmed through the connected YouTube channel.
const channelId = 'UCWLSsMmy8cgs_7aId-tm4Kw';
const publicFields = '_id slug name bio genre website profileImage youtubeChannelId updatedAt';
let publicCache;
const serialize = page => ({ id: String(page._id), slug: page.slug, name: page.name, bio: page.bio,
  genre: page.genre, website: page.website, profileImage: page.profileImage,
  youtubeUrl: 'https://www.youtube.com/channel/' + page.youtubeChannelId });

router.post('/mellavoss', auth, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const connection = await Connection.findOne({ userId: req.userId, channelId });
    if (!connection) return res.status(403).json({ message: 'Connect the Mella Voss YouTube channel to this account first.' });
    const existing = await ArtistPage.findOne({ slug: 'mellavoss' });
    if (existing) {
      if (String(existing.ownerId) !== String(req.userId)) return res.status(403).json({ message: 'This artist page is managed by another account.' });
      return res.json({ artist: serialize(existing) });
    }
    const token = await youtube.accessToken(connection);
    const data = await youtube.youtubeGet('channels', token, { part: 'snippet', mine: true });
    const channel = data.items?.find(item => item.id === channelId);
    if (!channel) return res.status(403).json({ message: 'Reconnect the Mella Voss channel before creating its artist page.' });
    const page = await ArtistPage.create({ slug: 'mellavoss', ownerId: req.userId, name: 'MellaVoss',
      youtubeChannelId: channelId, profileImage: channel.snippet?.thumbnails?.medium?.url || '' });
    publicCache = null;
    return res.status(201).json({ artist: serialize(page) });
  } catch { return res.status(503).json({ message: 'Could not create the artist page. Please retry.' }); }
});
router.get('/mellavoss/owner', auth, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const page = await ArtistPage.findOne({ slug: 'mellavoss', ownerId: req.userId }).select('_id');
    return res.json({ isOwner: Boolean(page) });
  } catch { return res.status(503).json({ message: 'Could not check page ownership.' }); }
});
router.put('/mellavoss', auth, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const { bio, genre, website } = req.body;
  if (typeof bio !== 'string' || bio.length > 1000 || typeof genre !== 'string' || genre.length > 80 || typeof website !== 'string' || website.length > 300) return res.status(400).json({ message: 'Please check your bio, genre, and website.' });
  if (website) {
    try { const url = new URL(website); if (url.protocol !== 'https:' || url.username || url.password) throw Error(); }
    catch { return res.status(400).json({ message: 'Use a complete HTTPS website address.' }); }
  }
  try {
    const page = await ArtistPage.findOneAndUpdate({ slug: 'mellavoss', ownerId: req.userId },
      { $set: { bio: bio.trim(), genre: genre.trim(), website: website.trim() } }, { new: true, runValidators: true });
    if (!page) return res.status(403).json({ message: 'Only the artist page owner can edit this profile.' });
    publicCache = null;
    return res.json({ artist: serialize(page) });
  } catch { return res.status(503).json({ message: 'Could not save the artist profile. Please retry.' }); }
});
router.get('/mellavoss', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    if (publicCache?.until > Date.now()) return res.json(publicCache.data);
    const page = await ArtistPage.findOne({ slug: 'mellavoss' }).select(publicFields + ' ownerId').lean();
    if (!page) return res.status(404).json({ message: 'MellaVoss’s artist page is not published yet.' });
    const result = { artist: serialize(page), releases: [], merchandise: [], posts: [], youtube: null };
    const connection = await Connection.findOne({ userId: page.ownerId, channelId: page.youtubeChannelId });
    if (connection) {
      try {
        const token = await youtube.accessToken(connection);
        const channels = await youtube.youtubeGet('channels', token, { part: 'snippet,statistics,contentDetails', id: page.youtubeChannelId });
        const channel = channels.items?.find(item => item.id === page.youtubeChannelId);
        if (channel) {
          result.youtube = { channel: youtube.channelSummary(channel), videos: [], updatedAt: new Date().toISOString() };
          const uploadsId = channel.contentDetails?.relatedPlaylists?.uploads;
          if (uploadsId) {
            const uploads = await youtube.youtubeGet('playlistItems', token, { part: 'contentDetails', playlistId: uploadsId, maxResults: 8 });
            const ids = uploads.items?.map(item => item.contentDetails?.videoId).filter(Boolean);
            if (ids?.length) {
              const videos = await youtube.youtubeGet('videos', token, { part: 'snippet,statistics,status', id: ids.join(',') });
              result.youtube.videos = (videos.items || []).filter(video => video.status?.privacyStatus === 'public').map(video => ({
                id: video.id, title: video.snippet?.title, image: video.snippet?.thumbnails?.medium?.url,
                publishedAt: video.snippet?.publishedAt, url: 'https://www.youtube.com/watch?v=' + video.id,
                views: video.statistics?.viewCount ?? null, likes: video.statistics?.likeCount ?? null,
              }));
            }
          }
        }
      } catch { result.youtubeUnavailable = true; }
    }
    publicCache = { data: result, until: Date.now() + 60000 };
    return res.json(result);
  } catch { return res.status(503).json({ message: 'The artist page is temporarily unavailable. Please retry.' }); }
});
module.exports = router;
