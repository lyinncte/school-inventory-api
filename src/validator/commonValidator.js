const { param } = require('express-validator');

exports.idParam = [param('id').isMongoId().withMessage('Format id tidak valid')];
