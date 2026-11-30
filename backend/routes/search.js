const express = require('express');
const User = require('../models/User');
const Product = require('../models/Product');
const SocialPost = require('../models/SocialPost');
const ArtistPage = require('../models/ArtistPage');

const router = express.Router();

router.get('/', async (req, res) => {
  if (typeof req.query.q !== 'string' || req.query.q.trim().length > 100) {
    return res.status(400).json({ message: 'Enter a search of 1–100 characters.' });
  }
  const q = req.query.q.trim();
  if (!q) return res.json({ query: '', artists: [], music: [], products: [], posts: [] });
  const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  try {
    const matchingArtists = await User.find({
      role: 'artist',
      isActive: { $ne: false },
      $or: [{ username: pattern }, { 'artistProfile.stageName': pattern }, { bio: pattern }, { 'artistProfile.genre': pattern }],
    }).select('_id username profileImage artistProfile.stageName artistProfile.genre bio').limit(20).lean();
    const artistPages = await ArtistPage.find({ $or: [{ name: pattern }, { slug: pattern }, { bio: pattern }, { genre: pattern }] })
      .select('_id slug name bio genre profileImage').limit(20).lean();
    const publicArtists = artistPages.map(page => ({ _id: page._id, username: page.slug, bio: page.bio,
      profileImage: page.profileImage, publicPath: '/artist/' + page.slug,
      artistProfile: { stageName: page.name, genre: page.genre ? [page.genre] : [] } }));
    const artistIds = matchingArtists.map(artist => artist._id);
    const [products, posts] = await Promise.all([
      Product.find({
        isActive: { $ne: false },
        $or: [{ name: pattern }, { description: pattern }, { artist: { $in: artistIds } }],
      }).select('name description artist price category type images stock')
        .populate('artist', 'username profileImage').sort({ createdAt: -1 }).limit(40).lean(),
      SocialPost.find({
        $and: [
          { $or: [{ visibility: 'public' }, { visibility: { $exists: false } }] },
          { $or: [{ moderationStatus: 'approved' }, { moderationStatus: { $exists: false } }] },
          { $or: [{ publishedAt: { $lte: new Date() } }, { publishedAt: { $exists: false } }] },
          { $or: [{ title: pattern }, { content: pattern }, { artist: { $in: artistIds } }] },
        ],
      }).select('title content artist platform platformUrl publishedAt media')
        .populate('artist', 'username profileImage').sort({ publishedAt: -1 }).limit(20).lean(),
    ]);
    const isMusic = product => ['album', 'single', 'ep'].includes(product.type) ||
      (product.category === 'digital' && /\b(album|single|ep)\b/i.test(product.name));
    return res.json({
      query: q,
      artists: [...publicArtists, ...matchingArtists],
      music: products.filter(isMusic),
      products: products.filter(product => !isMusic(product)),
      posts,
    });
  } catch {
    return res.status(500).json({ message: 'Search is temporarily unavailable. Please try again.' });
  }
});

module.exports = router;
