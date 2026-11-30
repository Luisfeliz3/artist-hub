const mongoose = require('mongoose');

module.exports = mongoose.model('YouTubeAuthorization', new mongoose.Schema({
  codeHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  challenge: { type: String, required: true },
  kind: { type: String, enum: ['state', 'completion'], required: true },
  payload: String,
  expiresAt: { type: Date, required: true, expires: 0 },
}));
