// Entry point untuk Vercel Serverless Function.
// Vercel tidak memakai app.listen(); ia memanggil fungsi ini setiap ada request masuk.
require('dotenv').config({ quiet: true });
const app = require('../src/app');
const connectDB = require('../src/config/db');

let connecting; // cache: koneksi database dibuat sekali per instance function

module.exports = async (req, res) => {
  try {
    connecting = connecting || connectDB({ exitOnFail: false });
    await connecting;
  } catch (err) {
    connecting = null; // coba lagi pada request berikutnya
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ status: 'error', message: 'Koneksi database gagal' }));
  }
  return app(req, res);
};
