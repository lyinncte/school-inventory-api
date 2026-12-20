const { body, query } = require('express-validator');

const STATUSES = ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'];

exports.create = [
  body('item').isMongoId().withMessage('Format id barang tidak valid'),
  body('quantity').isInt({ min: 1 }).withMessage('Jumlah pinjam harus bilangan bulat minimal 1').toInt(),
  body('dueDate')
    .isISO8601().withMessage('dueDate harus berformat tanggal ISO (contoh: 2026-12-31)')
    .bail()
    .toDate()
    .custom((value) => value > new Date()).withMessage('dueDate harus berada di masa depan'),
  body('notes').optional().isString().withMessage('Catatan harus berupa teks').trim()
];

exports.updateStatus = [
  body('status').isIn(STATUSES).withMessage(`status harus salah satu dari: ${STATUSES.join(', ')}`),
  body('rejectionReason').optional().isString().withMessage('Alasan penolakan harus berupa teks').trim(),
  body('rejectionReason')
    .if(body('status').equals('rejected'))
    .notEmpty().withMessage('Alasan penolakan wajib diisi saat menolak peminjaman')
];

exports.list = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat minimal 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus antara 1 sampai 100'),
  query('status').optional().isIn(STATUSES).withMessage(`status harus salah satu dari: ${STATUSES.join(', ')}`),
  query('user').optional().isMongoId().withMessage('Format id user tidak valid')
];
