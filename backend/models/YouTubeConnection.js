const mongoose = require('mongoose');

// Kept separate from public profiles and auth responses. Tokens are encrypted at rest.
module.exports = mongoose.model('YouTubeConnection', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  channelId: { type: String, required: true },
  credentials: { type: String, required: true },
}, { timestamps: true }));
