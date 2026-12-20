require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

(async () => {
  await connectDB();
  console.log('Status koneksi (1 = connected):', mongoose.connection.readyState);
  await mongoose.disconnect();
  console.log('Tes koneksi berhasil, koneksi ditutup.');
})();
