const mongoose = require('mongoose');

// exitOnFail = true  -> server biasa (npm run dev / npm start): berhenti jika koneksi gagal
// exitOnFail = false -> serverless (Vercel): lempar error agar bisa dibalas sebagai response 500
const connectDB = async ({ exitOnFail = true } = {}) => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    const message = 'MONGO_URI belum diisi (file .env atau Environment Variables di hosting)';
    if (exitOnFail) {
      console.error(message);
      process.exit(1);
    }
    throw new Error(message);
  }

  // Pakai ulang koneksi yang sudah ada (penting di serverless: satu instance melayani banyak request)
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB terhubung: ${conn.connection.host}/${conn.connection.name}`);
    return conn.connection;
  } catch (err) {
    console.error('Koneksi MongoDB gagal:', err.message);
    if (exitOnFail) process.exit(1);
    throw err;
  }
};

module.exports = connectDB;
