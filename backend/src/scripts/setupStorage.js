/**
 * Prepara el almacenamiento: crea los buckets en Supabase (o las carpetas en modo local).
 *   npm run storage:setup
 */
const { storage: cfg } = require('../config/env');
const { driver, BUCKETS } = require('../services/storage');

(async () => {
  try {
    console.log(`Driver de almacenamiento: ${driver.name}`);
    const pub = await driver.ensureBucket(BUCKETS.public, { isPublic: true, fileSizeLimit: cfg.maxImageSize });
    console.log(`  ✅ ${BUCKETS.public} (público): ${pub}`);
    const priv = await driver.ensureBucket(BUCKETS.private, { isPublic: false, fileSizeLimit: cfg.maxFileSize });
    console.log(`  ✅ ${BUCKETS.private} (privado): ${priv}`);
  } catch (err) {
    console.error('❌ Error preparando el almacenamiento:', err.message);
    process.exitCode = 1;
  }
})();
