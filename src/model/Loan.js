const mongoose = require('mongoose');
const auditPlugin = require('./auditPlugin');

const loanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },

  // Snapshot: salinan data barang saat transaksi, supaya riwayat tidak berubah
  // walaupun admin kemudian mengubah data barang aslinya
  itemSnapshot: {
    name: { type: String, required: true },
    categoryName: { type: String, required: true }
  },

  quantity: { type: Number, required: true, min: [1, 'Jumlah pinjam minimal 1'] },
  status: {
    type: String,
    enum: ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'],
    default: 'pending'
  },
  loanDate: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  returnedAt: { type: Date },
  notes: { type: String, trim: true },
  rejectionReason: { type: String, trim: true },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: { type: Date }
});

loanSchema.plugin(auditPlugin);
loanSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Loan', loanSchema);
