const { LessonMaterial } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const storage = require('../services/storage');
const { loadLesson, loadMaterial, assertCanManage, assertCanView } = require('../services/courseAccess');

const clean = (material) => {
  const { lesson, ...data } = material.toJSON();
  return data;
};

const typeFromMime = (mime) => {
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('video/')) return 'video';
  return 'file';
};

// POST /api/lessons/:lessonId/materials — material tipo enlace (JSON)
const create = async (req, res) => {
  const lesson = await loadLesson(req.params.lessonId);
  assertCanManage(req.user, lesson.unit.course);

  const { title, type, url } = req.body;
  const material = await LessonMaterial.create({ lessonId: lesson.id, title, type, url });
  res.status(201).json({ data: material });
};

// POST /api/lessons/:lessonId/materials/upload — material tipo archivo (multipart: file, title?, type?)
const upload = async (req, res) => {
  const lesson = await loadLesson(req.params.lessonId);
  const { course } = lesson.unit;
  assertCanManage(req.user, course);

  const file = await storage.uploadFile('private', storage.paths.material(course.id, lesson.id, req.file), req.file);
  try {
    const material = await LessonMaterial.create({
      lessonId: lesson.id,
      title: req.body.title || req.file.originalname,
      type: req.body.type || typeFromMime(req.file.mimetype),
      storagePath: file.storagePath,
      fileName: file.fileName,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
    });
    res.status(201).json({ data: material });
  } catch (err) {
    await storage.removeFiles('private', [file.storagePath]); // no dejar archivos huérfanos
    throw err;
  }
};

// GET /api/materials/:id/download — enlace temporal (firmado) para descargar el archivo
const download = async (req, res) => {
  const material = await loadMaterial(req.params.id);
  const { lesson } = material;
  const access = await assertCanView(req.user, lesson.unit.course);
  if (!lesson.isPublished && !access.canManage) throw ApiError.notFound('Material no encontrado');

  if (!material.storagePath) {
    return res.json({ data: { url: material.url, isExternal: true } });
  }
  const url = await storage.getSignedUrl(material.storagePath, material.fileName);
  return res.json({
    data: {
      url,
      isExternal: false,
      fileName: material.fileName,
      mimeType: material.mimeType,
      fileSize: material.fileSize,
      expiresIn: storage.signedUrlExpiresIn,
    },
  });
};

// PUT /api/materials/:id
const update = async (req, res) => {
  const material = await loadMaterial(req.params.id);
  assertCanManage(req.user, material.lesson.unit.course);

  const { title, type, url } = req.body;
  if (url && material.storagePath) throw ApiError.badRequest('Este material es un archivo; no se le puede asignar una URL');
  await material.update(compact({ title, type, url }));
  res.json({ data: clean(material) });
};

// DELETE /api/materials/:id — borra también el archivo del almacenamiento
const remove = async (req, res) => {
  const material = await loadMaterial(req.params.id);
  assertCanManage(req.user, material.lesson.unit.course);

  await material.destroy();
  await storage.removeFiles('private', [material.storagePath]);
  res.status(204).end();
};

module.exports = { create, upload, download, update, remove };
