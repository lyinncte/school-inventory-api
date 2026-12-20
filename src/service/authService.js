const User = require('../model/User');
const AppError = require('../util/AppError');
const { signToken } = require('../util/jwt');
const ACTIVITY = require('../util/activityTypes');
const activityLogService = require('./activityLogService');

exports.register = async ({ name, email, password }) => {
  const exists = await User.findOne({ email });
  if (exists) throw new AppError('Email sudah terdaftar', 409);

  // role selalu 'user'; role admin tidak bisa didapat lewat registrasi
  const user = new User({ name, email, password, role: 'user' });
  user.created_by = user._id.toString();
  user.updated_by = user._id.toString();
  await user.save();

  await activityLogService.log({
    user: user._id,
    activityType: ACTIVITY.REGISTER,
    description: `User ${user.email} melakukan registrasi`
  });

  return { user, token: signToken(user) };
};

exports.login = async ({ email, password }) => {
  const user = await User.findOne({ email, archived: false }).select('+password');

  // Pesan sengaja dibuat sama agar tidak membocorkan email mana yang terdaftar
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Email atau password salah', 401);
  }

  await activityLogService.log({
    user: user._id,
    activityType: ACTIVITY.LOGIN,
    description: `User ${user.email} berhasil login`
  });

  return { user, token: signToken(user) };
};
