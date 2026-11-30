const mongoose = require('mongoose');

// A public artist identity belongs to an account without changing that account's login or role.
module.exports = mongoose.model('ArtistPage', new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  name: { type: String, required: true, maxlength: 60 },
  bio: { type: String, default: '', maxlength: 1000 },
  genre: { type: String, default: '', maxlength: 80 },
  website: { type: String, default: '', maxlength: 300 },
  profileImage: { type: String, default: '' },
  youtubeChannelId: { type: String, required: true },
}, { timestamps: true }));
