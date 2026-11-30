const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'test-only-profile-secret';
const channelId = 'UCWLSsMmy8cgs_7aId-tm4Kw';
let page;
const matches = (value, query) => value && Object.entries(query).every(([key, match]) => String(value[key]) === String(match));
function chain(value) { return { select() { return this; }, lean: async () => value, then: (resolve, reject) => Promise.resolve(value).then(resolve, reject) }; }
const model = {
  findOne: query => chain(matches(page, query) ? page : null),
  create: async value => { page = { _id: 'artist-page', bio: '', genre: '', website: '', ...value }; return page; },
  findOneAndUpdate: async (query, update) => { if (!matches(page, query)) return null; Object.assign(page, update.$set); return page; },
};
const connection = { userId: 'developer', channelId, credentials: 'private-encrypted-credentials' };
const service = {
  accessToken: async () => 'private-access-token',
  youtubeGet: async (path, token, params) => {
    if (path === 'channels') return { items: [{ id: channelId, snippet: { title: 'Mella Voss', thumbnails: { medium: { url: 'https://yt3.googleusercontent.com/avatar' } } }, statistics: {}, contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }] };
    if (path === 'playlistItems') return { items: ['public', 'private', 'unlisted'].map(videoId => ({ contentDetails: { videoId } })) };
    return { items: ['public', 'private', 'unlisted'].map(privacyStatus => ({ id: privacyStatus, status: { privacyStatus }, snippet: { title: privacyStatus + '-video' }, statistics: { viewCount: '1' } })) };
  },
  channelSummary: channel => ({ id: channel.id, title: channel.snippet.title, views: '0', videos: '0', subscribers: '0' }),
};
const original = Module._load;
Module._load = function(request, parent, isMain) {
  if (parent?.filename.endsWith('/routes/artistPages.js')) {
    if (request.endsWith('/ArtistPage')) return model;
    if (request.endsWith('/YouTubeConnection')) return { findOne: async query => matches(connection, query) ? connection : null };
    if (request.endsWith('/youtube')) return service;
  }
  return original.call(this, request, parent, isMain);
};
const router = require('../routes/artistPages');
Module._load = original;
const express = require('express');
let server, base;
before(async () => { const app = express(); app.use(express.json()); app.use(router); server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); }); base = 'http://127.0.0.1:' + server.address().port; });
after(() => new Promise(resolve => server.close(resolve)));
const request = (path = '/mellavoss', method = 'GET', user, body) => fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(user ? { Authorization: 'Bearer ' + jwt.sign({ userId: user }, process.env.JWT_SECRET) } : {}) }, body: body && JSON.stringify(body) });
test('unpublished profile returns 404 without synthesizing an artist record', async () => { assert.equal((await request()).status, 404); });
test('creation requires the account with the verified Mella Voss channel', async () => { assert.equal((await request('/mellavoss', 'POST')).status, 401); assert.equal((await request('/mellavoss', 'POST', 'unrelated')).status, 403); const response = await request('/mellavoss', 'POST', 'developer'); assert.equal(response.status, 201); const data = await response.json(); assert.equal(data.artist.name, 'MellaVoss'); assert.equal(data.artist.bio, ''); assert(!JSON.stringify(data).includes('ownerId')); });
test('public profile only includes public videos and no owner or credentials', async () => { const r = await request(); assert.equal(r.status, 200); const text = await r.text(); const data = JSON.parse(text); assert.deepEqual(data.youtube.videos.map(v => v.id), ['public']); for (const value of ['ownerId', 'private-video', 'unlisted-video', 'private-access-token', 'credentials', 'developer']) assert(!text.includes(value)); assert.deepEqual(data.releases, []); assert.deepEqual(data.merchandise, []); assert.deepEqual(data.posts, []); });
test('edits require ownership and ignore attempts to transfer ownership or change channel', async () => { const values = { bio: 'Artist supplied bio', genre: 'Hip-hop', website: 'https://example.com', ownerId: 'unrelated', youtubeChannelId: 'other' }; assert.equal((await request('/mellavoss', 'PUT', 'unrelated', values)).status, 403); assert.equal((await request('/mellavoss', 'PUT', 'developer', values)).status, 200); assert.equal(page.ownerId, 'developer'); assert.equal(page.youtubeChannelId, channelId); assert.equal(page.bio, values.bio); const publicData = await (await request()).json(); assert.equal(publicData.artist.genre, 'Hip-hop'); });
test('profile edits reject unsafe links and malformed field types', async () => { for (const website of ['javascript:alert(1)', 'http://example.com', 'https://user:password@example.com']) assert.equal((await request('/mellavoss', 'PUT', 'developer', { bio: '', genre: '', website })).status, 400); assert.equal((await request('/mellavoss', 'PUT', 'developer', { bio: { bad: true }, genre: '', website: '' })).status, 400); });
test('ownership status identifies the manager without exposing identity', async () => { assert.deepEqual(await (await request('/mellavoss/owner', 'GET', 'developer')).json(), { isOwner: true }); assert.deepEqual(await (await request('/mellavoss/owner', 'GET', 'unrelated')).json(), { isOwner: false }); });
