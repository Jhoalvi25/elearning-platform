const path = require('path');
require('dotenv').config({ quiet: true });

// Variables obligatorias: si falta alguna, el servidor no arranca
const required = ['JWT_SECRET', 'DB_NAME', 'DB_USER'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Faltan variables de entorno: ${missing.join(', ')}`);
}

const port = Number(process.env.PORT) || 4000;
const mb = (value, fallback) => (Number(value) || fallback) * 1024 * 1024;

const storageDriver = process.env.STORAGE_DRIVER || 'local';
if (storageDriver === 'supabase' && (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)) {
  throw new Error('STORAGE_DRIVER=supabase requiere SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY');
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  // URL pública de esta API (para construir enlaces a archivos en modo local)
  publicApiUrl: (process.env.API_PUBLIC_URL || `http://localhost:${port}`).replace(/\/$/, ''),
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()),
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  storage: {
    driver: storageDriver, // 'local' | 'supabase'
    // Acepta la URL copiada con /rest/v1/ u otra ruta: nos quedamos con el origen del proyecto
    supabaseUrl: process.env.SUPABASE_URL && new URL(process.env.SUPABASE_URL).origin,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    publicBucket: process.env.STORAGE_PUBLIC_BUCKET || 'public-assets',
    privateBucket: process.env.STORAGE_PRIVATE_BUCKET || 'private-files',
    signedUrlExpiresIn: Number(process.env.SIGNED_URL_EXPIRES_IN) || 300, // segundos
    localDir: path.resolve(__dirname, '..', '..', 'uploads'),
    maxImageSize: mb(process.env.MAX_IMAGE_MB, 2),
    maxFileSize: mb(process.env.MAX_FILE_MB, 20),
  },
};
