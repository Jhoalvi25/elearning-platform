# Plataforma e-learning

Plataforma educativa con roles (administrador, docente y estudiante): cursos con unidades y lecciones, actividades (tareas y cuestionarios autocorregidos), calificaciones, foros, anuncios y administración de usuarios y categorías.

| Parte | Tecnologías |
|-------|-------------|
| `backend/` | Node.js, Express 5, Sequelize 6, PostgreSQL, JWT, express-validator, multer |
| `frontend/` | React 19, Vite, React Router 7, TanStack Query, Tailwind CSS v4 |
| Nube | Supabase (PostgreSQL + Storage) |

## Requisitos

- Node.js 20 o superior
- Una base de datos PostgreSQL (local o Supabase, ver [backend/docs/SUPABASE.md](backend/docs/SUPABASE.md))

## Puesta en marcha

### Backend

```bash
cd backend
npm install
cp .env.example .env    # completa los datos de la BD, JWT_SECRET y, si usas Supabase, sus claves
npm run db:migrate
npm run db:seed         # roles, usuarios y un curso de demostración
npm run dev             # http://localhost:4000/api
```

Si usas Supabase Storage, crea los buckets con `npm run storage:setup`. Para comprobar la conexión a la nube, ejecuta `npm run cloud:check`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:4000/api
npm run dev             # http://localhost:5173
```

## Usuarios de demostración

Los crea el seeder. La contraseña de todos es `Password123!`. Cámbiala en cualquier entorno público.

| Rol | Email |
|-----|-------|
| Administrador | admin@elearning.com |
| Docente | docente@elearning.com |
| Estudiante | estudiante@elearning.com |

`npm run db:seed` también carga datos de demostración para presentaciones (seeder `20261222000003-demo-showcase`, contenido en `backend/src/demo-data/showcase.js`):

- **Usuarios:** 4 docentes más (por ejemplo `andres.morales@elearning.com` o `sofia.ramirez@elearning.com`) y 24 estudiantes (`nombre.apellido@elearning.com`, 2 de ellos desactivados).
- **Contenido:** 10 cursos de 6 categorías (uno en borrador y uno archivado), con clases, cuestionarios, tareas, entregas, notas con comentarios, foros y anuncios.
- **Fechas relativas al día de carga:** hay cursos en marcha, entregas vencidas y calificadas, y otras por vencer. Para volver a generarlos con fechas actuales:

```bash
npx sequelize-cli db:seed:undo --seed 20261222000003-demo-showcase.js
npx sequelize-cli db:seed --seed 20261222000003-demo-showcase.js
```

## Seguridad

- Los archivos `.env` no se suben al repositorio; usa los `.env.example` como plantilla.
- `SUPABASE_SERVICE_ROLE_KEY` y `JWT_SECRET` solo se usan en el backend. Nunca los pongas en el frontend.
