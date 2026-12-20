const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const openapi = require('./docs/openapi');
const logger = require('./middleware/logger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Di Vercel, request melewati proxy. Diperlukan agar IP klien terbaca benar (rate limiting)
if (process.env.VERCEL) app.set('trust proxy', 1);

app.use(cors());
if (process.env.NODE_ENV !== 'test') app.use(logger);
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ status: 'success', message: 'School Inventory API berjalan', docs: '/api-docs' });
});

// Dokumentasi Swagger
app.get('/api-docs.json', (req, res) => res.json(openapi));
// Di Vercel, file statis Swagger tidak bisa disajikan dari node_modules, jadi dimuat dari CDN
const swaggerOptions = { customSiteTitle: 'School Inventory API Docs' };
if (process.env.VERCEL) {
  const cdn = 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.0.0';
  swaggerOptions.customCssUrl = `${cdn}/swagger-ui.min.css`;
  swaggerOptions.customJs = [`${cdn}/swagger-ui-bundle.js`, `${cdn}/swagger-ui-standalone-preset.js`];
}
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, swaggerOptions));

app.use('/api/auth', require('./route/authRoute'));
app.use('/api/categories', require('./route/categoryRoute'));
app.use('/api/items', require('./route/itemRoute'));
app.use('/api/loans', require('./route/loanRoute'));
app.use('/api/returns', require('./route/returnRoute'));
app.use('/api/activity-logs', require('./route/activityLogRoute'));
app.use('/api/external', require('./route/externalRoute'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
