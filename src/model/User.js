const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const auditPlugin = require('./auditPlugin');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Nama wajib diisi'], trim: true },
  email: {
    type: String,
    required: [true, 'Email wajib diisi'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password wajib diisi'],
    minlength: [6, 'Password minimal 6 karakter'],
    select: false
  },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
});

userSchema.plugin(auditPlugin);

// Hash password otomatis sebelum disimpan (hanya jika password baru/berubah)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
