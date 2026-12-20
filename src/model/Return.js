const mongoose = require('mongoose');
const auditPlugin = require('./auditPlugin');

const returnSchema = new mongoose.Schema({
  loan: { type: mongoose.Schema.Types.ObjectId, ref: 'Loan', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  returnDate: { type: Date, default: Date.now },
  conditionOnReturn: {
    type: String,
    enum: ['good', 'minor_damage', 'major_damage'],
    default: 'good'
  },
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  notes: { type: String, trim: true },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

returnSchema.plugin(auditPlugin);

// Satu loan hanya boleh punya satu pengajuan return yang masih pending
returnSchema.index({ loan: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });

module.exports = mongoose.model('Return', returnSchema);
