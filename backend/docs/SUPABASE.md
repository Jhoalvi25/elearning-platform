# Servicio cloud: Supabase

La plataforma usa **Supabase** (plan gratuito) como servicio en la nube para dos cosas:

| Servicio | Uso en la plataforma |
|---|---|
| **PostgreSQL gestionado** | Base de datos de producción (las mismas migraciones de Sequelize) |
| **Supabase Storage** | Archivos: avatares, portadas de cursos, materiales de clase y entregas |

## Arquitectura

```
React ──HTTP+JWT──▶ API Node/Express ──SQL (SSL)──▶ Supabase PostgreSQL
                          │
                          └──service key──▶ Supabase Storage
                                              ├─ public-assets  (público)
                                              └─ private-files  (privado, enlaces firmados)
```

- El frontend **nunca** habla directamente con Supabase: todo pasa por la API, que
  comprueba el rol y los permisos (p.ej. que el estudiante esté inscrito).
- **Archivos públicos** (avatares, portadas): URL permanente.
- **Archivos privados** (materiales, entregas): la API genera un **enlace firmado que
  caduca en 5 minutos** solo si el usuario tiene permiso.
- La CDN de Supabase cachea cada enlace firmado hasta que caduca: si se borra un archivo,
  un enlace ya emitido puede seguir funcionando como mucho `SIGNED_URL_EXPIRES_IN` segundos
  (300 por defecto). Los enlaces nuevos ya no se generan. Bájalo si necesitas una ventana menor.
- La *service key* vive solo en el backend (`.env`), nunca en el frontend.
- La migración `supabase-security` activa **Row Level Security** en todas las tablas y
  quita permisos a los roles `anon`/`authenticated`, para que nadie pueda leer la base de
  datos con la Data API pública de Supabase saltándose nuestra API.

En desarrollo se puede usar `STORAGE_DRIVER=local` (disco) sin cambiar código.

## Configuración paso a paso

### 1. Crear el proyecto
1. Entra en <https://supabase.com> → **New project**.
2. Elige un nombre, una **contraseña de base de datos** (guárdala) y la región más cercana.

### 2. Credenciales de la base de datos
En el proyecto pulsa **Connect** (arriba) → pestaña **Connection string** → método
**Session pooler** (la conexión directa solo funciona con IPv6). Verás algo así:

```
postgresql://postgres.abcdefghijkl:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:5432/postgres
```

Pásalo al `.env`:

```env
DB_HOST=aws-0-us-east-1.pooler.supabase.com
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres.abcdefghijkl
DB_PASSWORD=tu_contraseña
DB_SSL=true
```

### 3. Credenciales de Storage
- **Project URL**: *Project Settings → Data API* (`https://abcdefghijkl.supabase.co`).
- **Clave secreta**: *Project Settings → API Keys* → **Secret key** (`sb_secret_...`), o en
  proyectos antiguos la clave `service_role`.

```env
STORAGE_DRIVER=supabase
SUPABASE_URL=https://abcdefghijkl.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

### 4. Preparar la nube
```bash
npm run db:migrate      # crea las tablas en Supabase (+ seguridad RLS)
npm run db:seed         # datos de prueba (opcional; se puede repetir sin duplicar)
npm run storage:setup   # crea los buckets public-assets y private-files
npm run cloud:check     # verifica BD, seguridad y almacenamiento
```

## Límites del plan gratuito
- 500 MB de base de datos y 1 GB de archivos.
- El proyecto **se pausa tras 7 días sin actividad**; se reactiva desde el panel
  (conviene entrar antes de una presentación).
- Tamaños máximos configurados en la API: imágenes 2 MB, archivos 20 MB
  (`MAX_IMAGE_MB`, `MAX_FILE_MB`).

## Endpoints de archivos

| Método | Ruta | Descripción |
|---|---|---|
| PUT / DELETE | `/api/auth/me/avatar` | Subir / quitar avatar (imagen) |
| PUT | `/api/courses/:id/thumbnail` | Portada del curso (docente) |
| POST | `/api/lessons/:id/materials/upload` | Material de clase como archivo (docente) |
| GET | `/api/materials/:id/download` | Enlace firmado de descarga (inscritos) |
| POST | `/api/activities/:id/submissions` | Entrega con archivo (`multipart/form-data`, campo `file`) |
| GET | `/api/submissions/:id/download` | Enlace firmado de la entrega (autor o docente) |

Las subidas usan `multipart/form-data` con el archivo en el campo **`file`**. Se validan
el tipo (MIME + extensión) y el tamaño. Al borrar un curso, clase, actividad, material o
usuario, sus archivos se eliminan también del almacenamiento.
