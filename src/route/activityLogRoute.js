const express = require('express');
const controller = require('../controller/activityLogController');
const validator = require('../validator/activityLogValidator');
const validate = require('../middleware/validate');
const protect = require('../middleware/protect');
const restrictTo = require('../middleware/restrictTo');

const router = express.Router();
router.use(protect);

router.get('/my', restrictTo('user'), validator.list, validate, controller.getMine);
router.get('/', restrictTo('admin'), validator.list, validate, controller.getAll);

module.exports = router;
