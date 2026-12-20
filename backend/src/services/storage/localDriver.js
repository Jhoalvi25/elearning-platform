const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

/**
 * Driver local (disco) para desarrollar sin conexión a la nube.
 * Imita a Supabase: los archivos públicos se sirven estáticos y los privados
 * solo con un enlace firmado (HMAC) que caduca.
 */
module.exports = ({ localDir, publicApiUrl, secret, publicBucket }) => {
  const fullPath = (bucket, objectPath) => {
    const base = path.join(localDir, bucket);
    const target = path.resolve(base, objectPath);
    if (!target.startsWith(base + path.sep)) throw new Error('Ruta de archivo inválida');
    return target;
  };

  const sign = (bucket, objectPath, exp, name) =>
    crypto.createHmac('sha256', secret).update(`${bucket}|${objectPath}|${exp}|${name}`).digest('hex');

  const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');

  return {
    name: 'local',
    fullPath,

    async upload(bucket, objectPath, buffer) {
      const target = fullPath(bucket, objectPath);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, buffer, { flag: 'wx' }); // falla si ya existe
    },

    getPublicUrl(bucket, objectPath) {
      return `${publicApiUrl}/files/${bucket === publicBucket ? 'public' : bucket}/${encodePath(objectPath)}`;
    },

    async createSignedUrl(bucket, objectPath, expiresIn, downloadName = '') {
      const exp = Math.floor(Date.now() / 1000) + expiresIn;
      const sig = sign(bucket, objectPath, exp, downloadName);
      const qs = new URLSearchParams({ exp: String(exp), name: downloadName, sig });
      return `${publicApiUrl}/files/private/${encodePath(objectPath)}?${qs}`;
    },

    // Comprueba la firma de un enlace privado (usado por la ruta /files/private)
    verifySignature(bucket, objectPath, { exp, name = '', sig }) {
      if (!exp || !sig || Number(exp) < Math.floor(Date.now() / 1000)) return false;
      const expected = Buffer.from(sign(bucket, objectPath, exp, name), 'hex');
      const given = Buffer.from(String(sig), 'hex');
      return expected.length === given.length && crypto.timingSafeEqual(expected, given);
    },

    async remove(bucket, paths) {
      await Promise.all(paths.map((p) => fs.rm(fullPath(bucket, p), { force: true })));
    },

    async removePrefix(bucket, prefix) {
      await fs.rm(fullPath(bucket, prefix.replace(/\/$/, '')), { recursive: true, force: true });
    },

    async ensureBucket(bucket) {
      await fs.mkdir(path.join(localDir, bucket), { recursive: true });
      return 'carpeta lista';
    },
  };
};
