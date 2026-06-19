const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ip: {
      type: String,
      required: true,
    },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
    },
    device: {
      type: String,
      default: 'Unknown',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 3600, // Auto-expire documents after 1 hour (TTL index)
    },
  }
);

module.exports = mongoose.model('Session', sessionSchema);
