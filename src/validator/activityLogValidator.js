const { query } = require('express-validator');

exports.list = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat minimal 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus antara 1 sampai 100'),
  query('user').optional().isMongoId().withMessage('Format id user tidak valid'),
  query('source').optional().isIn(['internal', 'external']).withMessage('source harus internal atau external'),
  query('activityType').optional().isString().trim(),
  query('startDate').optional().isISO8601().withMessage('startDate harus berformat tanggal ISO (contoh: 2026-12-01)'),
  query('endDate')
    .optional()
    .isISO8601().withMessage('endDate harus berformat tanggal ISO (contoh: 2026-12-31)')
    .bail()
    .custom((value, { req }) => {
      if (req.query.startDate && new Date(value) < new Date(req.query.startDate)) {
        throw new Error('endDate tidak boleh lebih awal dari startDate');
      }
      return true;
    })
];
