const express = require('express');
const categoryController = require('../controller/categoryController');
const categoryValidator = require('../validator/categoryValidator');
const { idParam } = require('../validator/commonValidator');
const validate = require('../middleware/validate');
const protect = require('../middleware/protect');
const restrictTo = require('../middleware/restrictTo');

const router = express.Router();

// Publik
router.get('/', categoryController.getAll);
router.get('/:id', idParam, validate, categoryController.getOne);

// Khusus admin
router.use(protect, restrictTo('admin'));
router.post('/', categoryValidator.create, validate, categoryController.create);
router.put('/:id', idParam, categoryValidator.update, validate, categoryController.update);
router.delete('/:id', idParam, validate, categoryController.remove);

module.exports = router;
