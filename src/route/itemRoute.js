const express = require('express');
const itemController = require('../controller/itemController');
const itemValidator = require('../validator/itemValidator');
const { idParam } = require('../validator/commonValidator');
const validate = require('../middleware/validate');
const protect = require('../middleware/protect');
const restrictTo = require('../middleware/restrictTo');

const router = express.Router();

// Publik
router.get('/', itemValidator.list, validate, itemController.getAll);
router.get('/:id', idParam, validate, itemController.getOne);

// Khusus admin
router.use(protect, restrictTo('admin'));
router.post('/', itemValidator.create, validate, itemController.create);
router.put('/:id', idParam, itemValidator.update, validate, itemController.update);
router.delete('/:id', idParam, validate, itemController.remove);

module.exports = router;
