'use strict';

/**
 * Seguridad para Supabase.
 *
 * Supabase expone automáticamente las tablas del esquema "public" mediante su
 * API REST (Data API) a los roles "anon" y "authenticated", y la clave "anon"
 * es pública. Sin esto, cualquiera podría leer la tabla users (¡con los hashes
 * de contraseña!) sin pasar por nuestro backend.
 *
 * Solución: activar Row Level Security (RLS) en todas las tablas SIN políticas
 * (= nadie accede por la Data API) y retirar permisos a esos roles. Nuestro
 * backend se conecta como dueño de las tablas, que no está sujeto a RLS.
 *
 * En un PostgreSQL local (sin roles de Supabase) solo activa RLS, sin efecto
 * práctico porque el dueño de las tablas lo ignora.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      DO $$
      DECLARE t record;
      BEGIN
        FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
          EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
        END LOOP;

        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
          REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
          REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
          REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
          -- Tablas que creen futuras migraciones tampoco quedarán expuestas
          ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
          ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
          ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
        END IF;
      END $$;
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DO $$
      DECLARE t record;
      BEGIN
        FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
          EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t.tablename);
        END LOOP;
      END $$;
    `);
  },
};
