const mongoose = require('mongoose');
const auditPlugin = require('./auditPlugin');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Nama kategori wajib diisi'], trim: true },
  description: { type: String, trim: true, default: '' }
});

categorySchema.plugin(auditPlugin);

// Nama kategori unik, tetapi kategori yang sudah diarsipkan tidak ikut dihitung
categorySchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { archived: false } }
);

module.exports = mongoose.model('Category', categorySchema);
