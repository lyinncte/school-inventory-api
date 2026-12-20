require('dotenv').config({ quiet: true });
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
process.env.EXTERNAL_API_KEY = process.env.EXTERNAL_API_KEY || 'test-api-key';

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/model/User');
const Category = require('../src/model/Category');
const Item = require('../src/model/Item');

// Test memakai database terpisah (MONGO_URI_TEST) supaya data asli tidak terhapus
const connectTestDB = async () => {
  const uri = process.env.MONGO_URI_TEST;
  if (!uri) {
    throw new Error('MONGO_URI_TEST belum diisi di .env (gunakan nama database berbeda, contoh: inventaris-test)');
  }
  const dbName = new URL(uri.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://')).pathname.replace('/', '');
  if (!/test/i.test(dbName)) {
    throw new Error(`Nama database test harus mengandung kata "test" (sekarang: "${dbName}"), demi keamanan data`);
  }
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
};

const disconnectTestDB = async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
  await mongoose.disconnect();
};

// Admin dibuat langsung lewat model karena registrasi publik hanya menghasilkan role "user"
const createAdmin = async (email = 'admin.test@mail.com') => {
  const admin = new User({ name: 'Admin Test', email, password: 'admin123', role: 'admin' });
  await admin.save();
  const res = await request(app).post('/api/auth/login').send({ email, password: 'admin123' });
  return { user: admin, token: res.body.data.token };
};

const createUser = async (email = 'user.test@mail.com') => {
  const reg = await request(app)
    .post('/api/auth/register')
    .send({ name: 'User Test', email, password: 'user123' });
  return { user: reg.body.data.user, token: reg.body.data.token };
};

const createItem = async (overrides = {}) => {
  let category = await Category.findOne({ name: 'Kategori Test' });
  if (!category) category = await Category.create({ name: 'Kategori Test' });
  return Item.create({
    name: 'Barang Test',
    description: 'Barang untuk pengujian',
    stock: 5,
    category: category._id,
    ...overrides
  });
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const futureDate = (days = 7) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

module.exports = { app, request, connectTestDB, disconnectTestDB, createAdmin, createUser, createItem, auth, futureDate };
