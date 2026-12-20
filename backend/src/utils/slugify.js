const { Op } = require('sequelize');

// "Introducción a JavaScript" -> "introduccion-a-javascript"
const slugify = (text) =>
  text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita tildes
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200) || 'curso';

// Genera un slug único en la tabla del modelo: "titulo", "titulo-2", "titulo-3"...
const uniqueSlug = async (Model, text, excludeId) => {
  const base = slugify(text);
  const where = { slug: { [Op.or]: [base, { [Op.like]: `${base}-%` }] } };
  if (excludeId) where.id = { [Op.ne]: excludeId };

  const taken = new Set((await Model.findAll({ where, attributes: ['slug'] })).map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
};

module.exports = { slugify, uniqueSlug };
