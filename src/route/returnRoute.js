const express = require('express');
const controller = require('../controller/returnController');
const validator = require('../validator/returnValidator');
const { idParam } = require('../validator/commonValidator');
const validate = require('../middleware/validate');
const protect = require('../middleware/protect');
const restrictTo = require('../middleware/restrictTo');

const router = express.Router();
router.use(protect);

// User
router.post('/', restrictTo('user'), validator.create, validate, controller.create);
router.get('/my', restrictTo('user'), validator.list, validate, controller.getMine);

// Admin
router.get('/', restrictTo('admin'), validator.list, validate, controller.getAll);
router.patch('/:id/verify', restrictTo('admin'), idParam, validator.verify, validate, controller.verify);

module.exports = router;
