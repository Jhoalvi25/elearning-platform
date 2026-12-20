const { Op } = require('sequelize');
const { Category, sequelize } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');

const findOr404 = async (id) => {
  const category = await Category.findByPk(id);
  if (!category) throw ApiError.notFound('Categoría no encontrada');
  return category;
};

// Nombres únicos sin distinguir mayúsculas ("Programación" = "programación")
const assertUniqueName = async (name, excludeId) => {
  if (!name) return;
  const where = sequelize.where(sequelize.fn('lower', sequelize.col('name')), name.trim().toLowerCase());
  const existing = await Category.findOne({ where: excludeId ? { [Op.and]: [where, { id: { [Op.ne]: excludeId } }] } : where });
  if (existing) {
    throw ApiError.conflict(`Ya existe la categoría "${existing.name}"`, [{ field: 'name', message: 'Ya existe una categoría con ese nombre' }]);
  }
};

// GET /api/categories — público, con número de cursos publicados
const list = async (req, res) => {
  const categories = await Category.findAll({
    attributes: {
      include: [
        [
          sequelize.literal(
            `(SELECT COUNT(*)::int FROM courses c WHERE c.category_id = "Category"."id" AND c.status = 'published')`
          ),
          'coursesCount',
        ],
        // Todos los cursos (también borradores y archivados): para avisar antes de borrar
        [sequelize.literal('(SELECT COUNT(*)::int FROM courses c WHERE c.category_id = "Category"."id")'), 'coursesTotal'],
      ],
    },
    order: [['name', 'ASC']],
  });
  res.json({ data: categories });
};

// POST /api/categories — admin
const create = async (req, res) => {
  const { name, description } = req.body;
  await assertUniqueName(name);
  const category = await Category.create({ name, description });
  res.status(201).json({ data: category });
};

// PUT /api/categories/:id — admin
const update = async (req, res) => {
  const category = await findOr404(req.params.id);
  const { name, description } = req.body;
  await assertUniqueName(name, category.id);
  await category.update(compact({ name, description }));
  res.json({ data: category });
};

// DELETE /api/categories/:id — admin (los cursos quedan sin categoría)
const remove = async (req, res) => {
  const category = await findOr404(req.params.id);
  await category.destroy();
  res.status(204).end();
};

module.exports = { list, create, update, remove };
