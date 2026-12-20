const { body, query } = require('express-validator');

const CONDITIONS = ['good', 'minor_damage', 'major_damage'];

// isCreate = true  -> field wajib ada
// isCreate = false -> semua field opsional (update parsial)
const field = (name, isCreate) => (isCreate ? body(name) : body(name).optional());

const rules = (isCreate) => [
  field('name', isCreate).trim().notEmpty().withMessage('Nama barang wajib diisi'),
  field('description', isCreate).trim().notEmpty().withMessage('Deskripsi barang wajib diisi'),
  field('stock', isCreate)
    .isInt({ min: 0 })
    .withMessage('Stok harus berupa bilangan bulat minimal 0')
    .toInt(),
  body('condition').optional().isIn(CONDITIONS)
    .withMessage(`Kondisi harus salah satu dari: ${CONDITIONS.join(', ')}`),
  body('imageUrl').optional({ values: 'falsy' }).isURL().withMessage('imageUrl harus berupa URL yang valid'),
  field('category', isCreate).isMongoId().withMessage('Format id kategori tidak valid')
];

exports.create = rules(true);
exports.update = rules(false);

exports.list = [
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat minimal 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus antara 1 sampai 100'),
  query('category').optional().isMongoId().withMessage('Format id kategori tidak valid'),
  query('condition').optional().isIn(CONDITIONS)
    .withMessage(`condition harus salah satu dari: ${CONDITIONS.join(', ')}`)
];
