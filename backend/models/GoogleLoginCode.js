const mongoose = require('mongoose');

const googleLoginCodeSchema = new mongoose.Schema({
  codeHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  challenge: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

module.exports = mongoose.model('GoogleLoginCode', googleLoginCodeSchema);
