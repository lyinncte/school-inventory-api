const AppError = require('../util/AppError');

module.exports = (req, res, next) => {
  next(new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`, 404));
};
