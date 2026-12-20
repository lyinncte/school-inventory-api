const { body } = require('express-validator');

exports.createActivity = [
  body('userId').isMongoId().withMessage('userId harus berupa id user yang valid'),
  body('activityType').trim().notEmpty().withMessage('activityType wajib diisi'),
  body('description').optional().isString().withMessage('description harus berupa teks').trim()
];
