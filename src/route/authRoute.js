const express = require('express');
const authController = require('../controller/authController');
const authValidator = require('../validator/authValidator');
const validate = require('../middleware/validate');
const protect = require('../middleware/protect');

const router = express.Router();

router.post('/register', authValidator.register, validate, authController.register);
router.post('/login', authValidator.login, validate, authController.login);
router.get('/me', protect, authController.me);

module.exports = router;
