const User = require('../model/User');
const AppError = require('../util/AppError');
const catchAsync = require('../util/catchAsync');
const { verifyToken } = require('../util/jwt');

// Autentikasi: memastikan request membawa JWT yang valid
module.exports = catchAsync(async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Anda belum login, token tidak ditemukan', 401);
  }

  const token = header.split(' ')[1];
  const decoded = verifyToken(token); // error JWT ditangani errorHandler (401)

  const user = await User.findOne({ _id: decoded.id, archived: false });
  if (!user) {
    throw new AppError('User pemilik token ini sudah tidak ada', 401);
  }

  req.user = user;
  next();
});
