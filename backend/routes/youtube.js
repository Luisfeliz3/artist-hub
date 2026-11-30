const express = require('express');
const { randomBytes, createHash } = require('crypto');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Connection = require('../models/YouTubeConnection');
const Authorization = require('../models/YouTubeAuthorization');
const youtube = require('../services/youtube');
const router = express.Router();
const clientURL = () => process.env.CLIENT_URL || 'http://localhost:3000';
const cache = new Map();

router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.post('/connect', auth, async (req, res) => {
  if (!youtube.configured()) return res.status(503).json({ message: 'Google OAuth needs to be configured before connecting YouTube.' });
  if (typeof req.body.challenge !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(req.body.challenge)) return res.status(400).json({ message: 'Start the connection again from Artist Hub.' });
  try {
    if (!await User.exists({ _id: req.userId, isActive: { $ne: false } })) return res.sendStatus(403);
    const state = randomBytes(32).toString('hex');
    await Authorization.deleteMany({ userId: req.userId });
    await Authorization.create({ codeHash: youtube.hash(state), userId: req.userId, challenge: req.body.challenge,
      kind: 'state', expiresAt: new Date(Date.now() + 600000) });
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: youtube.callbackURL(),
      response_type: 'code', scope: youtube.scope, access_type: 'offline', prompt: 'consent select_account', state }).toString();
    return res.json({ url: url.href });
  } catch { return res.status(503).json({ message: 'Could not start the connection. Please retry.' }); }
});

// No bearer tokens or Google credentials travel through the browser. A short-lived
// completion code must be exchanged by the same signed-in user with their verifier.
router.get('/callback', async (req, res) => {
  const destination = new URL('/connections', clientURL());
  const fail = code => { destination.searchParams.set('youtube', code); return res.redirect(destination.href); };
  try {
    if (typeof req.query.state !== 'string' || !/^[a-f0-9]{64}$/.test(req.query.state)) return fail('invalid_state');
    const attempt = await Authorization.findOneAndDelete({ codeHash: youtube.hash(req.query.state), kind: 'state', expiresAt: { $gt: new Date() } });
    if (!attempt) return fail('invalid_state');
    if (req.query.error) return fail('cancelled');
    if (typeof req.query.code !== 'string' || req.query.code.length > 4096) return fail('failed');
    const tokens = await youtube.tokenRequest({ code: req.query.code, grant_type: 'authorization_code', redirect_uri: youtube.callbackURL() });
    if (!tokens.access_token || !tokens.refresh_token || !tokens.scope?.split(' ').includes(youtube.scope)) return fail('permission_required');
    const channels = await youtube.youtubeGet('channels', tokens.access_token, { part: 'snippet,statistics', mine: true });
    if (!channels.items?.length) return fail('no_channel');
    const code = randomBytes(32).toString('hex');
    await Authorization.create({ codeHash: youtube.hash(code), userId: attempt.userId, challenge: attempt.challenge,
      kind: 'completion', expiresAt: new Date(Date.now() + 60000), payload: youtube.encrypt({ channelId: channels.items[0].id,
        accessToken: tokens.access_token, refreshToken: tokens.refresh_token, expiresAt: Date.now() + (tokens.expires_in || 3600) * 1000 }) });
    destination.hash = new URLSearchParams({ youtube_code: code }).toString();
    return res.redirect(destination.href);
  } catch (error) { return fail(youtube.safeError(error).code.toLowerCase()); }
});
router.post('/complete', auth, async (req, res) => {
  const { code, verifier } = req.body;
  if (typeof code !== 'string' || !/^[a-f0-9]{64}$/.test(code) || typeof verifier !== 'string' || !/^[a-f0-9]{64}$/.test(verifier)) return res.status(400).json({ message: 'This connection link is invalid. Connect YouTube again.' });
  try {
    const attempt = await Authorization.findOneAndDelete({ codeHash: youtube.hash(code), userId: req.userId, kind: 'completion',
      challenge: createHash('sha256').update(verifier).digest('base64url'), expiresAt: { $gt: new Date() } });
    if (!attempt) return res.status(400).json({ message: 'This connection link expired. Connect YouTube again.' });
    const { channelId, ...credentials } = youtube.decrypt(attempt.payload);
    await Connection.findOneAndUpdate({ userId: req.userId }, { $set: { channelId, credentials: youtube.encrypt(credentials) } }, { upsert: true });
    cache.delete(String(req.userId));
    return res.json({ connected: true });
  } catch { return res.status(503).json({ message: 'Could not save this connection. Please connect again.' }); }
});
router.get('/connection', auth, async (req, res) => {
  try {
    const connection = await Connection.findOne({ userId: req.userId });
    if (!connection) return res.json({ connected: false, configured: youtube.configured() });
    const cached = cache.get(String(req.userId));
    if (cached?.until > Date.now()) return res.json(cached.data);
    const token = await youtube.accessToken(connection);
    const result = await youtube.youtubeGet('channels', token, { part: 'snippet,statistics,contentDetails', mine: true });
    const channel = result.items?.find(item => item.id === connection.channelId);
    if (!channel) return res.status(409).json({ connected: true, code: 'RECONNECT_REQUIRED', message: 'The connected channel is no longer available. Reconnect to choose your channel.' });
    const playlist = channel.contentDetails?.relatedPlaylists?.uploads;
    let videos = [];
    let videosUnavailable = false;
    if (playlist) {
      try {
        const uploads = await youtube.youtubeGet('playlistItems', token, { part: 'contentDetails', playlistId: playlist, maxResults: 8 });
        const ids = uploads.items?.map(item => item.contentDetails?.videoId).filter(Boolean);
        if (ids?.length) {
          const details = await youtube.youtubeGet('videos', token, { part: 'snippet,statistics,status', id: ids.join(',') });
          videos = (details.items || []).map(video => ({ id: video.id, title: video.snippet?.title,
            image: video.snippet?.thumbnails?.medium?.url, publishedAt: video.snippet?.publishedAt,
            visibility: video.status?.privacyStatus, url: 'https://www.youtube.com/watch?v=' + video.id,
            views: video.statistics?.viewCount ?? null, likes: video.statistics?.likeCount ?? null, comments: video.statistics?.commentCount ?? null }));
        }
      } catch { videosUnavailable = true; }
    }
    const data = { connected: true, channel: youtube.channelSummary(channel), videos, videosUnavailable, updatedAt: new Date().toISOString() };
    if (cache.size >= 100) cache.delete(cache.keys().next().value);
    cache.set(String(req.userId), { data, until: Date.now() + 60000 });
    return res.json(data);
  } catch (error) { return res.status(503).json({ connected: true, ...youtube.safeError(error) }); }
});
router.delete('/connection', auth, async (req, res) => {
  try {
    await Connection.deleteOne({ userId: req.userId });
    await Authorization.deleteMany({ userId: req.userId });
    cache.delete(String(req.userId));
    return res.json({ connected: false, configured: youtube.configured() });
  } catch { return res.status(503).json({ message: 'Could not disconnect. Please retry.' }); }
});
module.exports = router;
