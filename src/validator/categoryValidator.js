const { body } = require('express-validator');

exports.create = [
  body('name').trim().notEmpty().withMessage('Nama kategori wajib diisi'),
  body('description').optional().isString().withMessage('Deskripsi harus berupa teks').trim()
];

exports.update = [
  body('name').optional().trim().notEmpty().withMessage('Nama kategori tidak boleh kosong'),
  body('description').optional().isString().withMessage('Deskripsi harus berupa teks').trim()
];
