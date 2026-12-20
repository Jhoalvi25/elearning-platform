const crypto = require('crypto');
const path = require('path');
const { storage: cfg, publicApiUrl, jwt } = require('../../config/env');
const { slugify } = require('../../utils/slugify');

/**
 * Fachada de almacenamiento. El resto de la app solo usa estas funciones
 * y no sabe si los archivos están en disco o en Supabase.
 *
 *  - "public":  avatares y portadas de cursos (URL pública permanente)
 *  - "private": materiales y entregas (solo con enlace firmado que caduca)
 */
const driver =
  cfg.driver === 'supabase'
    ? require('./supabaseDriver')(cfg)
    : require('./localDriver')({ ...cfg, publicApiUrl, secret: jwt.secret });

const BUCKETS = { public: cfg.publicBucket, private: cfg.privateBucket };

/**
 * Caché de la CDN (Cache-Control al subir):
 *  - público: 1 h. Cada versión tiene nombre único (uuid): reemplazar nunca sirve una copia vieja.
 *  - privado: 0, para que la CDN no guarde copias de archivos privados.
 * Nota: Supabase cachea igualmente cada ENLACE FIRMADO hasta que caduca, así que tras borrar
 * un archivo un enlace ya emitido puede funcionar como mucho SIGNED_URL_EXPIRES_IN segundos.
 */
const CACHE_SECONDS = { public: 3600, private: 0 };

// "Mi Informe Final.PDF" -> "<uuid>-mi-informe-final.pdf"
const uniqueName = (originalName) => {
  const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 10);
  const base = slugify(path.basename(originalName, path.extname(originalName))).slice(0, 60) || 'archivo';
  return `${crypto.randomUUID()}-${base}${ext}`;
};

// Rutas dentro de los buckets: todo lo de un curso cuelga de courses/<id>/ para poder borrarlo junto
const paths = {
  avatar: (userId, file) => `avatars/${userId}/${uniqueName(file.originalname)}`,
  courseThumbnail: (courseId, file) => `courses/${courseId}/thumbnail/${uniqueName(file.originalname)}`,
  material: (courseId, lessonId, file) => `courses/${courseId}/lessons/${lessonId}/${uniqueName(file.originalname)}`,
  submission: (courseId, activityId, studentId, file) =>
    `courses/${courseId}/activities/${activityId}/${studentId}/${uniqueName(file.originalname)}`,
  coursePrefix: (courseId) => `courses/${courseId}/`,
  lessonPrefix: (courseId, lessonId) => `courses/${courseId}/lessons/${lessonId}/`,
  activityPrefix: (courseId, activityId) => `courses/${courseId}/activities/${activityId}/`,
  avatarPrefix: (userId) => `avatars/${userId}/`,
};

const uploadFile = async (visibility, objectPath, file) => {
  await driver.upload(BUCKETS[visibility], objectPath, file.buffer, file.mimetype, {
    cacheSeconds: CACHE_SECONDS[visibility],
  });
  return {
    storagePath: objectPath,
    fileName: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size,
    ...(visibility === 'public' && { publicUrl: driver.getPublicUrl(BUCKETS.public, objectPath) }),
  };
};

const getSignedUrl = (objectPath, downloadName) =>
  driver.createSignedUrl(BUCKETS.private, objectPath, cfg.signedUrlExpiresIn, downloadName);

// Si una URL pública es de nuestro bucket, devuelve la ruta del objeto (para poder borrarlo)
const publicPathFromUrl = (url) => {
  if (!url) return null;
  const prefix = driver.getPublicUrl(BUCKETS.public, '');
  return url.startsWith(prefix) ? decodeURIComponent(url.slice(prefix.length)) : null;
};

/**
 * Borrado "best effort": si falla el almacenamiento no se rompe la petición
 * (la BD ya está bien); queda registrado en el log para limpiarlo después.
 */
const safely = (label, fn) =>
  fn().catch((err) => console.error(`[storage] No se pudo ${label}:`, err.message));

const removeFiles = (visibility, objectPaths) => {
  const list = objectPaths.filter(Boolean);
  return list.length ? safely(`borrar ${list.length} archivo(s)`, () => driver.remove(BUCKETS[visibility], list)) : Promise.resolve();
};

const removePrefix = (visibility, prefix) =>
  safely(`borrar ${prefix}`, () => driver.removePrefix(BUCKETS[visibility], prefix));

module.exports = {
  driver,
  BUCKETS,
  paths,
  uploadFile,
  getSignedUrl,
  publicPathFromUrl,
  removeFiles,
  removePrefix,
  signedUrlExpiresIn: cfg.signedUrlExpiresIn,
};
