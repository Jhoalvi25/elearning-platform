const { createClient } = require('@supabase/supabase-js');

/**
 * Driver de Supabase Storage. Usa la service_role key, que salta las políticas
 * de seguridad: por eso SOLO vive en el backend y los permisos los decide nuestra API.
 */
module.exports = ({ supabaseUrl, serviceRoleKey }) => {
  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const fail = (action, error) => {
    const err = new Error(`Supabase Storage (${action}): ${error.message}`);
    err.cause = error;
    throw err;
  };

  // Lista recursivamente todos los archivos bajo un prefijo (Supabase lista por carpetas)
  const listAll = async (bucket, prefix) => {
    const files = [];
    const walk = async (folder) => {
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await client.storage.from(bucket).list(folder, { limit: 1000, offset });
        if (error) fail('list', error);
        for (const entry of data) {
          const full = folder ? `${folder}/${entry.name}` : entry.name;
          if (entry.id === null) await walk(full); // carpeta
          else files.push(full);
        }
        if (data.length < 1000) break;
      }
    };
    await walk(prefix.replace(/\/$/, ''));
    return files;
  };

  return {
    name: 'supabase',

    async upload(bucket, objectPath, buffer, contentType, { cacheSeconds = 3600 } = {}) {
      const { error } = await client.storage
        .from(bucket)
        .upload(objectPath, buffer, { contentType, upsert: false, cacheControl: String(cacheSeconds) });
      if (error) fail('upload', error);
    },

    getPublicUrl(bucket, objectPath) {
      return client.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl;
    },

    async createSignedUrl(bucket, objectPath, expiresIn, downloadName) {
      const { data, error } = await client.storage
        .from(bucket)
        .createSignedUrl(objectPath, expiresIn, { download: downloadName || true });
      if (error) fail('signedUrl', error);
      return data.signedUrl;
    },

    async remove(bucket, paths) {
      if (!paths.length) return;
      for (let i = 0; i < paths.length; i += 1000) {
        const { error } = await client.storage.from(bucket).remove(paths.slice(i, i + 1000));
        if (error) fail('remove', error);
      }
    },

    async removePrefix(bucket, prefix) {
      await this.remove(bucket, await listAll(bucket, prefix));
    },

    // Crea los buckets si no existen (usado por `npm run storage:setup`)
    async ensureBucket(bucket, { isPublic, fileSizeLimit }) {
      const { data } = await client.storage.getBucket(bucket);
      if (data) {
        const { error } = await client.storage.updateBucket(bucket, { public: isPublic, fileSizeLimit });
        if (error) fail('updateBucket', error);
        return 'actualizado';
      }
      const { error } = await client.storage.createBucket(bucket, { public: isPublic, fileSizeLimit });
      if (error) fail('createBucket', error);
      return 'creado';
    },
  };
};
