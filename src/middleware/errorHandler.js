module.exports = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Terjadi kesalahan pada server';

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Format JSON pada body request tidak valid';
  }
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Format ${err.path} tidak valid`;
  }
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }
  if (err.code === 11000) {
    statusCode = 409;
    message = `Data duplikat pada field: ${Object.keys(err.keyValue || {}).join(', ')}`;
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token tidak valid atau sudah kedaluwarsa, silakan login ulang';
  }

  if (statusCode >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Terjadi kesalahan pada server';
  }

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'error' : 'fail',
    message
  });
};
