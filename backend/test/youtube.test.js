const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const { createHash } = require('crypto');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'test-only-signing-secret-not-a-real-credential';
process.env.GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'test-only';
process.env.GOOGLE_CALLBACK_URL = 'https://api.example.com/api/auth/google/callback';
process.env.CLIENT_URL = 'https://app.example.com';
const attempts = [], connections = [];
let nowId = 0, refreshCount = 0, failChannels = false;
const matches = (row, query) => Object.entries(query).every(([key, value]) => value?.$gt ? row[key] > value.$gt : String(row[key]) === String(value));
const authModel = {
  create: async value => { const row = { ...value, _id: String(++nowId) }; attempts.push(row); return row; },
  deleteMany: async query => { for (let i = attempts.length - 1; i >= 0; i--) if (matches(attempts[i], query)) attempts.splice(i, 1); },
  findOneAndDelete: async query => { const index = attempts.findIndex(row => matches(row, query)); return index < 0 ? null : attempts.splice(index, 1)[0]; },
};
const connectionModel = {
  findOne: async query => connections.find(row => matches(row, query)),
  findOneAndUpdate: async (query, update) => { let row = connections.find(item => matches(item, query)); if (!row) { row = { ...query, _id: String(++nowId) }; connections.push(row); } Object.assign(row, update.$set); return row; },
  updateOne: async (query, update) => { const row = connections.find(item => matches(item, query)); if (row) Object.assign(row, update.$set); },
  deleteOne: async query => { const index = connections.findIndex(row => matches(row, query)); if (index >= 0) connections.splice(index, 1); },
};
const axios = {
  post: async (url, params) => { if (params.get('grant_type') === 'refresh_token') refreshCount++; return { data: { access_token: 'private-access-token', refresh_token: 'private-refresh-token', expires_in: 3600, scope: 'https://www.googleapis.com/auth/youtube.readonly' } }; },
  get: async url => {
    if (url.endsWith('/channels')) {
      if (failChannels) throw { response: { status: 403, data: { error: { errors: [{ reason: 'accessNotConfigured' }] } } } };
      return { data: { items: [{ id: 'UC-owned-channel', snippet: { title: 'My channel' }, statistics: { subscriberCount: '20', hiddenSubscriberCount: true, viewCount: '100', videoCount: '1' }, contentDetails: { relatedPlaylists: { uploads: 'uploads-owned' } } }] } };
    }
    if (url.endsWith('/playlistItems')) return { data: { items: [{ contentDetails: { videoId: 'video-owned' } }] } };
    return { data: { items: [{ id: 'video-owned', snippet: { title: 'My private beat' }, status: { privacyStatus: 'private' }, statistics: { viewCount: '5' } }] } };
  },
};
const originalLoad = Module._load;
Module._load = function(request, parent, isMain) {
  if (parent?.filename.includes('/youtube')) {
    if (request === 'axios') return axios;
    if (request.endsWith('/YouTubeConnection')) return connectionModel;
    if (request.endsWith('/YouTubeAuthorization')) return authModel;
    if (request.endsWith('/User')) return { exists: async () => true };
  }
  return originalLoad.call(this, request, parent, isMain);
};
const youtube = require('../services/youtube');
const router = require('../routes/youtube');
Module._load = originalLoad;
const express = require('express');
let server, base;
before(async () => { const app = express(); app.use(express.json()); app.use('/api/youtube', router); server = await new Promise(resolve => { const running = app.listen(0, '127.0.0.1', () => resolve(running)); }); base = 'http://127.0.0.1:' + server.address().port + '/api/youtube'; });
after(() => new Promise(resolve => server.close(resolve)));
async function request(path, { user = 'owner', method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (user) headers.Authorization = 'Bearer ' + jwt.sign({ userId: user }, process.env.JWT_SECRET);
  return fetch(base + path, { method, headers, body: body && JSON.stringify(body), redirect: 'manual' });
}
async function pending(user = 'owner') {
  const verifier = 'a'.repeat(64);
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const start = await request('/connect', { user, method: 'POST', body: { challenge } });
  assert.equal(start.status, 200);
  const url = new URL((await start.json()).url);
  assert.equal(url.searchParams.get('scope'), youtube.scope);
  assert.equal(url.searchParams.get('redirect_uri'), 'https://api.example.com/api/youtube/callback');
  const callback = await request('/callback?state=' + url.searchParams.get('state') + '&code=google-code', { user: null });
  const redirect = new URL(callback.headers.get('location'));
  assert.equal(redirect.origin, 'https://app.example.com');
  return { code: new URLSearchParams(redirect.hash.slice(1)).get('youtube_code'), verifier, state: url.searchParams.get('state') };
}
test('tokens are authenticated encrypted values; tampering fails', () => { const encrypted = youtube.encrypt({ token: 'sensitive' }); assert(!encrypted.includes('sensitive')); assert.deepEqual(youtube.decrypt(encrypted), { token: 'sensitive' }); const parts = encrypted.split('.'); parts[1] = Buffer.alloc(16).toString('base64'); assert.throws(() => youtube.decrypt(parts.join('.'))); });
test('connection endpoints require login and challenge validation', async () => { assert.equal((await request('/connection', { user: null })).status, 401); assert.equal((await request('/connect', { method: 'POST', body: { challenge: 'bad' } })).status, 400); });
test('OAuth completion is bound to initiating user and browser and cannot replay', async () => {
  const value = await pending(); assert(value.code);
  assert.equal((await request('/complete', { user: 'other', method: 'POST', body: value })).status, 400);
  assert.equal((await request('/complete', { method: 'POST', body: { ...value, verifier: 'b'.repeat(64) } })).status, 400);
  assert.equal((await request('/complete', { method: 'POST', body: value })).status, 200);
  assert.equal((await request('/complete', { method: 'POST', body: value })).status, 400);
  const replay = await request('/callback?state=' + value.state + '&code=google-code', { user: null }); assert(replay.headers.get('location').includes('invalid_state'));
});
test('dashboard shows owned data, hidden counts stay unavailable, credentials never returned', async () => {
  const response = await request('/connection'); assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json(); assert.equal(body.channel.subscribers, null); assert.equal(body.channel.title, 'My channel'); assert.equal(body.videos[0].visibility, 'private'); assert(!JSON.stringify(body).includes('private-access-token')); assert(!JSON.stringify(body).includes('refreshToken'));
  const other = await (await request('/connection', { user: 'other' })).json(); assert.equal(other.connected, false); assert(!other.channel);
});
test('expired authorizations fail even before database TTL cleanup', async () => { const value = await pending('expiring'); attempts.find(row => row.codeHash === youtube.hash(value.code)).expiresAt = new Date(0); assert.equal((await request('/complete', { user: 'expiring', method: 'POST', body: value })).status, 400); });
test('expired access tokens refresh once across concurrent requests', async () => { const connection = connections[0]; connection.credentials = youtube.encrypt({ accessToken: 'old', refreshToken: 'refresh', expiresAt: 0 }); await Promise.all([youtube.accessToken(connection), youtube.accessToken(connection)]); assert.equal(refreshCount, 1); assert.equal(youtube.decrypt(connection.credentials).accessToken, 'private-access-token'); });
test('disconnect removes owner credentials and does not change another account', async () => { assert.equal((await request('/connection', { user: 'other', method: 'DELETE' })).status, 200); assert.equal(connections.length, 1); assert.equal((await request('/connection', { method: 'DELETE' })).status, 200); assert.equal(connections.length, 0); assert.equal((await (await request('/connection')).json()).connected, false); });
test('disabled YouTube API produces a safe actionable error', async () => { failChannels = true; const value = await pending().catch(() => null); assert.equal(value?.code, null); assert.equal(youtube.safeError({ response: { status: 403, data: { error: { errors: [{ reason: 'accessNotConfigured' }] } } } }).code, 'API_DISABLED'); });
