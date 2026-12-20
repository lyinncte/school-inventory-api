const { rateLimit } = require('express-rate-limit');

// Pembatas request untuk endpoint callback eksternal (nilai plus di brief)
exports.externalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'fail', message: 'Terlalu banyak request, coba lagi nanti' }
});
