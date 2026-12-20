const jwt = require('jsonwebtoken');
const AppError = require('./AppError');

exports.signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new AppError('JWT_SECRET belum diisi di file .env', 500);
  }
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

exports.verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);
