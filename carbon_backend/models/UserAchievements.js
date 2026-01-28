const mongoose = require('mongoose');

const UserAchievementsSchema = new mongoose.Schema({
  name: { type: String, required: true },
  scanCount: { type: Number, default: 0 },
  achievements: {
    firstScan: { type: Boolean, default: false },
    fiveScans: { type: Boolean, default: false },
    tenScans: { type: Boolean, default: false },
    twentyScans: { type: Boolean, default: false }
  }
});

module.exports = mongoose.model('UserAchievements', UserAchievementsSchema);
