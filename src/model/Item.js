const mongoose = require('mongoose');
const auditPlugin = require('./auditPlugin');

const itemSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Nama barang wajib diisi'], trim: true },
  description: { type: String, required: [true, 'Deskripsi barang wajib diisi'], trim: true },
  stock: { type: Number, required: [true, 'Stok wajib diisi'], min: [0, 'Stok tidak boleh negatif'] },
  condition: {
    type: String,
    enum: ['good', 'minor_damage', 'major_damage'],
    default: 'good'
  },
  imageUrl: { type: String, trim: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true }
});

itemSchema.plugin(auditPlugin);
itemSchema.index({ category: 1, condition: 1 });

module.exports = mongoose.model('Item', itemSchema);
