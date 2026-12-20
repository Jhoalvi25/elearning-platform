// Lee ?page=&limit= y devuelve los valores para Sequelize
const getPagination = (query, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, offset: (page - 1) * limit };
};

const paginated = ({ rows, count }, { page, limit }) => ({
  data: rows,
  meta: { total: count, page, limit, totalPages: Math.ceil(count / limit) },
});

module.exports = { getPagination, paginated };
