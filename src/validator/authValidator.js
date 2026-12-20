const { body } = require('express-validator');

exports.register = [
  body('name').trim().notEmpty().withMessage('Nama wajib diisi'),
  body('email').trim().toLowerCase().isEmail().withMessage('Format email tidak valid'),
  body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter')
];

exports.login = [
  body('email').trim().toLowerCase().isEmail().withMessage('Format email tidak valid'),
  body('password').notEmpty().withMessage('Password wajib diisi')
];
