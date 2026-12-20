const { body, query } = require('express-validator');

const CONDITIONS = ['good', 'minor_damage', 'major_damage'];

exports.create = [
  body('loan').isMongoId().withMessage('Format id peminjaman tidak valid'),
  body('conditionOnReturn').optional().isIn(CONDITIONS)
    .withMessage(`conditionOnReturn harus salah satu dari: ${CONDITIONS.join(', ')}`),
  body('notes').optional().isString().withMessage('Catatan harus berupa teks').trim()
];

exports.verify = [
  body('status').optional().isIn(['verified', 'rejected'])
    .withMessage('status harus verified atau rejected'),
  body('conditionOnReturn').optional().isIn(CONDITIONS)
    .withMessage(`conditionOnReturn harus salah satu dari: ${CONDITIONS.join(', ')}`),
  body('notes').optional().isString().withMessage('Catatan harus berupa teks').trim()
];

exports.list = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat minimal 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus antara 1 sampai 100'),
  query('status').optional().isIn(['pending', 'verified', 'rejected'])
    .withMessage('status harus pending, verified, atau rejected'),
  query('user').optional().isMongoId().withMessage('Format id user tidak valid')
];
