const express = require('express');
const controller = require('../controller/externalController');
const validator = require('../validator/externalValidator');
const validate = require('../middleware/validate');
const verifyApiKey = require('../middleware/apiKey');
const { externalLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Urutan: batasi request -> cek API Key -> validasi body -> controller
router.post('/activity', externalLimiter, verifyApiKey, validator.createActivity, validate, controller.createActivity);

module.exports = router;
