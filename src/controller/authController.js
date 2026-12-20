const authService = require('../service/authService');
const catchAsync = require('../util/catchAsync');

exports.register = catchAsync(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  res.status(201).json({
    status: 'success',
    message: 'Registrasi berhasil',
    data: { user, token }
  });
});

exports.login = catchAsync(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.status(200).json({
    status: 'success',
    message: 'Login berhasil',
    data: { user, token }
  });
});

exports.me = (req, res) => {
  res.status(200).json({ status: 'success', data: { user: req.user } });
};
