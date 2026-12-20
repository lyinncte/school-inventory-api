const crypto = require('crypto');
const AppError = require('../util/AppError');

// Perbandingan waktu-konstan supaya key tidak bisa ditebak lewat selisih waktu respons
const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

module.exports = (req, res, next) => {
  if (!process.env.EXTERNAL_API_KEY) {
    return next(new AppError('EXTERNAL_API_KEY belum dikonfigurasi di server', 500));
  }

  const apiKey = req.headers['x-api-key'];
  if (!apiKey) return next(new AppError('API Key tidak ditemukan', 401));
  if (!safeEqual(apiKey, process.env.EXTERNAL_API_KEY)) {
    return next(new AppError('API Key tidak valid', 403));
  }
  next();
};
