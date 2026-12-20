const path = require('path');
const express = require('express');
const { driver, BUCKETS } = require('../services/storage');
const { storage } = require('../config/env');
const ApiError = require('../utils/ApiError');

/**
 * Sirve archivos SOLO cuando STORAGE_DRIVER=local.
 * Con Supabase los enlaces apuntan directamente a la nube y esta ruta no se monta.
 */
const router = express.Router();

// Públicos (avatares, portadas)
router.use('/public', express.static(path.join(storage.localDir, BUCKETS.public), { fallthrough: false, index: false }));

// Privados: solo con firma válida y sin caducar
router.get('/private/*objectPath', (req, res) => {
  const objectPath = req.params.objectPath.join('/');
  if (!driver.verifySignature(BUCKETS.private, objectPath, req.query)) {
    throw ApiError.forbidden('Enlace inválido o caducado');
  }
  const file = driver.fullPath(BUCKETS.private, objectPath);
  res.download(file, req.query.name || path.basename(file), (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: { message: 'Archivo no encontrado' } });
  });
});

module.exports = router;
