/**
 * Verifica la configuración en la nube (Supabase):
 *   npm run cloud:check
 *
 * 1. Conexión a la base de datos (SSL) y migraciones aplicadas
 * 2. Que las tablas NO estén expuestas por la Data API de Supabase (RLS)
 * 3. Almacenamiento: subir → enlace firmado → descargar → borrar
 */
const { storage: cfg } = require('../config/env');
const { sequelize } = require('../models');
const { driver, BUCKETS, getSignedUrl } = require('../services/storage');

const ok = (msg) => console.log(`  ✅ ${msg}`);
const bad = (msg) => {
  console.log(`  ❌ ${msg}`);
  process.exitCode = 1;
};

const checkDatabase = async () => {
  console.log('\nBase de datos');
  const { host, port, database } = sequelize.config;
  await sequelize.authenticate();
  ok(`Conectado a ${database} @ ${host}:${port}`);

  // Se mira el socket del cliente: con un pooler (Supabase) pg_stat_ssl describiría el tramo pooler→BD
  const connection = await sequelize.connectionManager.getConnection({ type: 'read' });
  const socket = connection.connection && connection.connection.stream;
  const encrypted = Boolean(socket && socket.encrypted);
  const protocol = encrypted && socket.getProtocol ? socket.getProtocol() : '';
  sequelize.connectionManager.releaseConnection(connection);
  encrypted ? ok(`Conexión cifrada (${protocol || 'TLS'})`) : console.log('  ⚠️  Conexión sin cifrar (normal en local; en Supabase pon DB_SSL=true)');

  const [migrations] = await sequelize.query('SELECT name FROM "SequelizeMeta" ORDER BY name').catch(() => [[]]);
  migrations.length ? ok(`${migrations.length} migraciones aplicadas`) : bad('No hay migraciones aplicadas: ejecuta npm run db:migrate');

  const [[{ users }]] = await sequelize.query('SELECT COUNT(*)::int AS users FROM users').catch(() => [[{ users: 0 }]]);
  ok(`${users} usuario(s) en la tabla users${users ? '' : ' (ejecuta npm run db:seed para datos de prueba)'}`);

  // Seguridad: en Supabase, las tablas deben tener RLS y el rol anon no debe tener permisos
  const [[{ isSupabase }]] = await sequelize.query(`SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AS "isSupabase"`);
  if (isSupabase) {
    const [exposed] = await sequelize.query(`
      SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
        AND NOT c.relrowsecurity AND has_table_privilege('anon', c.oid, 'SELECT')`);
    exposed.length
      ? bad(`Tablas expuestas a la Data API: ${exposed.map((t) => t.relname).join(', ')} (ejecuta npm run db:migrate)`)
      : ok('Ninguna tabla expuesta a la Data API de Supabase (RLS activo, rol anon sin permisos)');
  }
};

const checkStorage = async () => {
  console.log(`\nAlmacenamiento (driver: ${driver.name})`);
  const objectPath = `healthcheck/${Date.now()}.txt`;
  const content = Buffer.from('prueba de almacenamiento e-learning');

  await driver.upload(BUCKETS.private, objectPath, content, 'text/plain');
  ok(`Archivo subido a ${BUCKETS.private}`);
  try {
    const url = await getSignedUrl(objectPath, 'prueba.txt');
    ok('Enlace firmado generado');

    if (driver.name === 'local') {
      ok('(modo local: la descarga se prueba con el servidor en marcha)');
    } else {
      const res = await fetch(url);
      const body = Buffer.from(await res.arrayBuffer());
      res.ok && body.equals(content) ? ok('Descarga con el enlace firmado correcta') : bad(`Descarga fallida (HTTP ${res.status})`);

      const unsigned = await fetch(url.split('?')[0].replace('/object/sign/', '/object/public/'));
      unsigned.ok ? bad('¡El bucket privado es accesible sin firma! Ejecuta npm run storage:setup') : ok('El bucket privado no es accesible sin firma');
    }
  } finally {
    await driver.remove(BUCKETS.private, [objectPath]);
    ok('Archivo de prueba borrado');
  }
};

(async () => {
  console.log(`Comprobando configuración (STORAGE_DRIVER=${cfg.driver})`);
  try {
    await checkDatabase();
  } catch (err) {
    bad(`Base de datos: ${err.message}`);
  }
  try {
    await checkStorage();
  } catch (err) {
    bad(`Almacenamiento: ${err.message}${cfg.driver === 'supabase' ? ' (¿ejecutaste npm run storage:setup?)' : ''}`);
  }
  await sequelize.close();
  console.log(process.exitCode ? '\nHay problemas que revisar.' : '\nTodo correcto.');
})();
