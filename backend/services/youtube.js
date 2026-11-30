const axios = require('axios');
const { createHash, randomBytes, createCipheriv, createDecipheriv } = require('crypto');
const Connection = require('../models/YouTubeConnection');

const scope = 'https://www.googleapis.com/auth/youtube.readonly';
const configured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.JWT_SECRET);
const callbackURL = () => process.env.YOUTUBE_CALLBACK_URL || new URL('/api/youtube/callback', process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3001').href;
const hash = value => createHash('sha256').update(value).digest('hex');
const key = () => createHash('sha256').update('artist-hub:youtube:v1:' + process.env.JWT_SECRET).digest();

function encrypt(value) {
  if (!process.env.JWT_SECRET) throw new Error('Missing encryption secret');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map(part => part.toString('base64')).join('.');
}
function decrypt(value) {
  const [iv, tag, data] = value.split('.').map(part => Buffer.from(part, 'base64'));
  const cipher = createDecipheriv('aes-256-gcm', key(), iv);
  cipher.setAuthTag(tag);
  return JSON.parse(Buffer.concat([cipher.update(data), cipher.final()]).toString('utf8'));
}
async function tokenRequest(params) {
  const response = await axios.post('https://oauth2.googleapis.com/token', new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    ...params,
  }), { timeout: 15000 });
  return response.data;
}
async function youtubeGet(path, token, params) {
  return (await axios.get('https://www.googleapis.com/youtube/v3/' + path, {
    headers: { Authorization: 'Bearer ' + token }, params, timeout: 15000,
  })).data;
}
const refreshes = new Map();
async function accessToken(connection) {
  const id = String(connection.userId);
  const credentials = decrypt(connection.credentials);
  if (credentials.expiresAt > Date.now() + 60000) return credentials.accessToken;
  if (!refreshes.has(id)) {
    refreshes.set(id, (async () => {
      const next = await tokenRequest({ grant_type: 'refresh_token', refresh_token: credentials.refreshToken });
      const value = { accessToken: next.access_token, refreshToken: next.refresh_token || credentials.refreshToken,
        expiresAt: Date.now() + (next.expires_in || 3600) * 1000 };
      await Connection.updateOne({ _id: connection._id }, { $set: { credentials: encrypt(value) } });
      return value.accessToken;
    })().finally(() => refreshes.delete(id)));
  }
  return refreshes.get(id);
}
function channelSummary(channel) {
  return { id: channel.id, title: channel.snippet?.title, description: channel.snippet?.description,
    image: channel.snippet?.thumbnails?.medium?.url, url: 'https://www.youtube.com/channel/' + channel.id,
    subscribers: channel.statistics?.hiddenSubscriberCount ? null : channel.statistics?.subscriberCount ?? null,
    views: channel.statistics?.viewCount ?? null, videos: channel.statistics?.videoCount ?? null };
}
function safeError(error) {
  const reason = error.response?.data?.error?.errors?.[0]?.reason;
  const status = error.response?.status;
  if (reason === 'accessNotConfigured' || reason === 'serviceDisabled') return { code: 'API_DISABLED', message: 'Enable YouTube Data API v3 in the Artist Hub Google Cloud project, then retry.' };
  if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded' || status === 429) return { code: 'QUOTA_EXCEEDED', message: 'YouTube’s request limit has been reached. Please try again later.' };
  if (status === 401 || error.response?.data?.error === 'invalid_grant' || reason === 'insufficientPermissions') return { code: 'RECONNECT_REQUIRED', message: 'YouTube access expired or was removed. Connect your channel again.' };
  return { code: 'YOUTUBE_UNAVAILABLE', message: 'YouTube could not be reached. Please try again.' };
}
module.exports = { scope, configured, callbackURL, hash, encrypt, decrypt, tokenRequest, youtubeGet, accessToken, channelSummary, safeError };
