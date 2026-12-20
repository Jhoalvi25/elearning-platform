const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');
const { storage: cfg } = require('../config/env');

// Tipos permitidos: tipo MIME -> extensiones válidas
const IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
};

const DOCUMENT_TYPES = {
  ...IMAGE_TYPES,
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
  'text/plain': ['.txt'],
  'text/csv': ['.csv'],
  'application/zip': ['.zip'],
  'application/x-zip-compressed': ['.zip'],
  'video/mp4': ['.mp4'],
  'audio/mpeg': ['.mp3'],
};

/**
 * Crea un middleware que acepta UN archivo en el campo indicado (multipart/form-data).
 * El archivo queda en memoria (req.file.buffer) y luego se sube al almacenamiento.
 * Si la petición no es multipart, simplemente continúa (req.file = undefined).
 */
const single = (field, { types, maxSize, label }) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    // Los navegadores envían el nombre del archivo en UTF-8 (por defecto se leería como latin1: 'GuÃ­a')
    defParamCharset: 'utf8',
    limits: { fileSize: maxSize, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const allowed = types[file.mimetype];
      if (!allowed || !allowed.includes(ext)) {
        const exts = [...new Set(Object.values(types).flat())].join(', ');
        return cb(ApiError.badRequest(`Tipo de archivo no permitido para ${label}. Formatos aceptados: ${exts}`));
      }
      return cb(null, true);
    },
  });
  return upload.single(field);
};

const mb = (bytes) => `${Math.round(bytes / 1024 / 1024)} MB`;

// En multipart todos los campos llegan como texto: convierte "answers" (JSON) en objeto
const parseJsonFields = (...fields) => (req, res, next) => {
  if (!req.is('multipart/form-data')) return next();
  for (const field of fields) {
    if (typeof req.body[field] === 'string' && req.body[field].trim()) {
      try {
        req.body[field] = JSON.parse(req.body[field]);
      } catch {
        throw ApiError.badRequest(`El campo "${field}" debe ser JSON válido`);
      }
    }
  }
  next();
};

const requireFile = (req, res, next) => {
  if (!req.file) throw ApiError.badRequest('Debes adjuntar un archivo en el campo "file"');
  next();
};

module.exports = {
  imageUpload: single('file', { types: IMAGE_TYPES, maxSize: cfg.maxImageSize, label: `imágenes (máx. ${mb(cfg.maxImageSize)})` }),
  documentUpload: single('file', { types: DOCUMENT_TYPES, maxSize: cfg.maxFileSize, label: `archivos (máx. ${mb(cfg.maxFileSize)})` }),
  parseJsonFields,
  requireFile,
  limits: { image: mb(cfg.maxImageSize), file: mb(cfg.maxFileSize) },
};
