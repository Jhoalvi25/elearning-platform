const { port, nodeEnv } = require('./config/env');
const app = require('./app');
const { sequelize } = require('./models');

const start = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Base de datos conectada');

    const server = app.listen(port, () => {
      console.log(`🚀 API (${nodeEnv}) escuchando en http://localhost:${port}/api`);
    });

    // Cierre ordenado (Ctrl+C, docker stop, etc.)
    const shutdown = async (signal) => {
      console.log(`\n${signal} recibido. Cerrando servidor...`);
      server.close(async () => {
        await sequelize.close();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('❌ No se pudo iniciar el servidor:', err.message);
    process.exit(1);
  }
};

start();
