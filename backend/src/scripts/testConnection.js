const { sequelize } = require('../models');

(async () => {
  try {
    await sequelize.authenticate();
    const [[{ version }]] = await sequelize.query('SELECT version()');
    console.log('✅ Conexión a PostgreSQL correcta');
    console.log(`   BD: ${sequelize.config.database} @ ${sequelize.config.host}:${sequelize.config.port}`);
    console.log(`   ${version}`);
  } catch (err) {
    console.error('❌ No se pudo conectar a la base de datos:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
})();
