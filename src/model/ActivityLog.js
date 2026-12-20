const mongoose = require('mongoose');
const auditPlugin = require('./auditPlugin');

const activityLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  activityType: { type: String, required: [true, 'activityType wajib diisi'], trim: true },
  description: { type: String, trim: true },
  source: { type: String, enum: ['internal', 'external'], default: 'internal' },
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { collection: 'activity_logs' });

activityLogSchema.plugin(auditPlugin);
activityLogSchema.index({ user: 1, created_at: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
