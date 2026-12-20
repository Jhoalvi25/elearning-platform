const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { nodeEnv, corsOrigin, storage } = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// cross-origin: permite que el frontend (otro puerto/dominio) muestre imágenes servidas por la API
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (nodeEnv !== 'test') app.use(morgan(nodeEnv === 'production' ? 'combined' : 'dev'));

app.use('/api', routes);

// Archivos en disco (solo en modo local; con Supabase se sirven desde la nube)
if (storage.driver === 'local') app.use('/files', require('./routes/files.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
