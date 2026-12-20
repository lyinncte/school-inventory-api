const express = require('express');
const controller = require('../controller/loanController');
const validator = require('../validator/loanValidator');
const { idParam } = require('../validator/commonValidator');
const validate = require('../middleware/validate');
const protect = require('../middleware/protect');
const restrictTo = require('../middleware/restrictTo');

const router = express.Router();
router.use(protect);

// User  (rute "/my" harus sebelum "/:id")
router.post('/', restrictTo('user'), validator.create, validate, controller.create);
router.get('/my', restrictTo('user'), validator.list, validate, controller.getMine);
router.get('/my/:id', restrictTo('user'), idParam, validate, controller.getMineById);

// Admin
router.get('/', restrictTo('admin'), validator.list, validate, controller.getAll);
router.get('/:id', restrictTo('admin'), idParam, validate, controller.getOne);
router.patch('/:id/status', restrictTo('admin'), idParam, validator.updateStatus, validate, controller.updateStatus);

module.exports = router;
