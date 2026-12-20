require('dotenv').config({ quiet: true });

// Configuración compartida por la app y por sequelize-cli
const base = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  dialect: 'postgres',
  logging: process.env.DB_LOGGING === 'true' ? console.log : false,
  define: {
    underscored: true, // columnas en snake_case (created_at, role_id...)
    timestamps: true,
  },
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  // Registra los seeders ejecutados (tabla SequelizeData) para no repetirlos en cada db:seed
  seederStorage: 'sequelize',
  seederStorageTableName: 'SequelizeData',
  // Supabase (y la mayoría de bases de datos en la nube) exige SSL
  dialectOptions:
    process.env.DB_SSL === 'true' ? { ssl: { require: true, rejectUnauthorized: false } } : {},
};

module.exports = {
  development: { ...base },
  test: { ...base, database: process.env.DB_NAME_TEST },
  production: { ...base, logging: false },
};
