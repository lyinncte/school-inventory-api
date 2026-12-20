const AppError = require('../util/AppError');

// Otorisasi: membatasi akses berdasarkan role. Contoh: restrictTo('admin')
module.exports = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('Anda tidak memiliki izin untuk mengakses endpoint ini', 403));
  }
  next();
};
