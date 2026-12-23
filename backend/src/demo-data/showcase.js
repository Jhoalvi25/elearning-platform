'use strict';

/**
 * Contenido de demostración (para presentaciones / video demo).
 * Lo usa el seeder 20261222000003-demo-showcase.js.
 *
 * Convenciones:
 *  - Fechas relativas a "hoy" en días: negativo = pasado, positivo = futuro.
 *  - Autor en foros: 'T' = docente del curso, 'C' = estudiante demo (Carlos),
 *    un número = n-ésimo estudiante inscrito en el curso.
 */

const TEACHERS = [
  { firstName: 'Andrés', lastName: 'Morales', email: 'andres.morales@elearning.com', bio: 'Matemático y docente universitario con 12 años de experiencia. Me encanta hacer que el cálculo se entienda.' },
  { firstName: 'Sofía', lastName: 'Ramírez', email: 'sofia.ramirez@elearning.com', bio: 'Diseñadora UX/UI. He trabajado en productos digitales para banca y e-commerce.' },
  { firstName: 'Diego', lastName: 'Fernández', email: 'diego.fernandez@elearning.com', bio: 'Científico de datos. Python, pandas y visualización son mi día a día.' },
  { firstName: 'Valentina', lastName: 'Castro', email: 'valentina.castro@elearning.com', bio: 'Profesora de inglés certificada (CELTA). Clases prácticas y orientadas a la conversación.' },
];

// [nombre, apellido, activo]
const STUDENTS = [
  ['María', 'López', true], ['Juan', 'Martínez', true], ['Ana', 'Rodríguez', true], ['Luis', 'García', true],
  ['Camila', 'Torres', true], ['Mateo', 'Vargas', true], ['Isabella', 'Rojas', true], ['Santiago', 'Herrera', true],
  ['Valeria', 'Mendoza', true], ['Sebastián', 'Silva', true], ['Daniela', 'Ortiz', true], ['Nicolás', 'Jiménez', true],
  ['Gabriela', 'Ruiz', true], ['Alejandro', 'Navarro', true], ['Lucía', 'Delgado', true], ['Tomás', 'Castillo', true],
  ['Paula', 'Molina', true], ['Martín', 'Suárez', true], ['Sara', 'Romero', true], ['Emilio', 'Acosta', true],
  ['Natalia', 'Peña', true], ['Joaquín', 'Ríos', true], ['Renata', 'Guerrero', false], ['Felipe', 'Medina', false],
];

const CATEGORIES = [
  { name: 'Matemáticas', description: 'Cálculo, álgebra y estadística' },
  { name: 'Diseño', description: 'Diseño de experiencia e interfaces' },
  { name: 'Ciencia de datos', description: 'Análisis de datos, Python y machine learning' },
  { name: 'Idiomas', description: 'Cursos de inglés y otros idiomas' },
  { name: 'Negocios', description: 'Marketing, emprendimiento y ofimática' },
];

const FEEDBACK = {
  high: [
    '¡Excelente trabajo! Muy bien organizado y con ejemplos claros.',
    'Muy completo. Se nota el esfuerzo, sigue así.',
    'Impecable. Me gustó especialmente cómo justificaste cada decisión.',
  ],
  mid: [
    'Buen trabajo. Revisa los detalles de formato y la conclusión.',
    'Vas por buen camino; te faltó profundizar en el último punto.',
    'Correcto en general. Repasa los ejemplos de la clase para afinar.',
  ],
  low: [
    'Faltan varios puntos del enunciado. Escríbeme si tienes dudas.',
    'Hay errores de concepto importantes; te recomiendo repasar la unidad.',
  ],
};

const SUBMISSION_TEXTS = [
  'Adjunto mi entrega. Seguí los pasos del enunciado y agregué comentarios explicando cada parte.',
  'Aquí está mi trabajo. Tuve algunas dudas en el último punto, pero creo que quedó bien.',
  'Entrego la actividad completa. Incluí una pequeña conclusión al final.',
  'Hola profe, esta es mi entrega. Agradezco cualquier comentario para mejorar.',
  'Listo. Me tomó más de lo esperado pero aprendí bastante haciéndolo.',
];

// ---------------------------------------------------------------------------
// Cursos
// ---------------------------------------------------------------------------
const COURSES = [
  {
    slug: 'desarrollo-web-con-react',
    title: 'Desarrollo web con React',
    teacher: 'docente@elearning.com',
    category: 'Programación',
    status: 'published',
    start: -28,
    end: 56,
    students: 16,
    carlos: { progress: 0.55 },
    dropped: 1,
    description: `Aprende a construir interfaces modernas con **React**, la librería más usada del ecosistema frontend.

### Lo que aprenderás
- Componentes, JSX y props
- Estado con \`useState\` y efectos con \`useEffect\`
- Navegación con React Router y consumo de APIs

**Requisitos:** conocimientos básicos de HTML, CSS y JavaScript.`,
    units: [
      {
        title: 'Unidad 1: Fundamentos de React',
        description: 'Qué es React y cómo se piensa en componentes',
        lessons: [
          {
            title: '¿Qué es React?',
            minutes: 15,
            content: `## ¿Qué es React?

React es una librería de JavaScript para construir **interfaces de usuario** a partir de piezas reutilizables llamadas *componentes*.

- Es **declarativo**: describes *qué* quieres ver y React se encarga del *cómo*.
- Usa un **DOM virtual** para actualizar solo lo necesario.
- Tiene un ecosistema enorme (routers, formularios, estado global...).

> En este curso usaremos **Vite** para crear los proyectos.`,
            materials: [{ title: 'Documentación oficial de React', type: 'link', url: 'https://react.dev/learn' }],
          },
          {
            title: 'Componentes y JSX',
            minutes: 25,
            content: `## Componentes y JSX

Un componente es una función que devuelve JSX:

\`\`\`jsx
function Saludo({ nombre }) {
  return <h1>Hola, {nombre} 👋</h1>;
}
\`\`\`

### Reglas de JSX
1. Devuelve **un solo elemento raíz** (o un fragmento \`<>...</>\`).
2. Usa \`className\` en lugar de \`class\`.
3. Las expresiones van entre llaves \`{ }\`.`,
          },
          {
            title: 'Props y composición',
            minutes: 20,
            content: `## Props

Las *props* son los parámetros de un componente. Son **de solo lectura**.

\`\`\`jsx
<Tarjeta titulo="React" nivel="Intermedio" />
\`\`\`

La **composición** consiste en construir componentes grandes a partir de otros pequeños, usando \`children\` cuando sea útil.`,
          },
        ],
      },
      {
        title: 'Unidad 2: Estado y efectos',
        description: 'Hooks esenciales para dar vida a la interfaz',
        lessons: [
          {
            title: 'useState paso a paso',
            minutes: 30,
            content: `## useState

\`\`\`jsx
const [contador, setContador] = useState(0);

<button onClick={() => setContador((c) => c + 1)}>
  Clics: {contador}
</button>
\`\`\`

- Cada cambio de estado provoca un **nuevo render**.
- Usa la forma funcional \`setX((prev) => ...)\` cuando el nuevo valor depende del anterior.`,
          },
          {
            title: 'useEffect y ciclo de vida',
            minutes: 30,
            content: `## useEffect

Sirve para **sincronizar** el componente con algo externo (una API, un temporizador, el título de la página...).

\`\`\`jsx
useEffect(() => {
  document.title = \`Tienes \${pendientes} tareas\`;
}, [pendientes]);
\`\`\`

⚠️ Si no necesitas sincronizar nada externo, probablemente **no necesitas un efecto**.`,
          },
          {
            title: 'Formularios controlados',
            minutes: 25,
            content: `## Formularios controlados

El valor del input vive en el estado de React:

\`\`\`jsx
<input value={email} onChange={(e) => setEmail(e.target.value)} />
\`\`\`

Así puedes validar mientras el usuario escribe y deshabilitar el botón de envío si hay errores.`,
          },
        ],
      },
      {
        title: 'Unidad 3: Rutas y datos',
        description: 'Aplicaciones con varias páginas y datos remotos',
        lessons: [
          {
            title: 'Navegación con React Router',
            minutes: 25,
            content: `## React Router

\`\`\`jsx
<Routes>
  <Route path="/" element={<Inicio />} />
  <Route path="/cursos/:slug" element={<Curso />} />
</Routes>
\`\`\`

Con \`useParams()\` lees los parámetros de la URL y con \`<Link>\` navegas sin recargar la página.`,
          },
          {
            title: 'Consumir APIs con fetch',
            minutes: 35,
            published: false,
            content: `## Consumir APIs

*(Clase en preparación)* Veremos \`fetch\`, manejo de errores, estados de carga y una introducción a TanStack Query.`,
          },
        ],
      },
    ],
    activities: [
      {
        unit: 0,
        title: 'Cuestionario: JSX y componentes',
        description: 'Comprueba lo aprendido en la Unidad 1. Tienes **un intento**.',
        type: 'quiz',
        maxScore: 10,
        weight: 15,
        due: -18,
        questions: [
          { statement: '¿Qué atributo se usa en JSX en lugar de `class`?', type: 'multiple_choice', options: ['class', 'className', 'cssClass', 'style'], correct: 1 },
          { statement: 'Las props de un componente pueden modificarse dentro del propio componente.', type: 'true_false', correct: false },
          { statement: '¿Qué herramienta usamos en el curso para crear proyectos de React?', type: 'short_answer', correct: ['Vite'] },
          { statement: 'Un componente de React debe devolver un único elemento raíz (o un fragmento).', type: 'true_false', correct: true },
        ],
      },
      {
        unit: 0,
        title: 'Tarea: tarjeta de perfil',
        description: `Crea un componente \`TarjetaPerfil\` que reciba por props **nombre**, **foto**, **profesión** y una lista de **habilidades**.

- Usa composición (al menos 2 componentes).
- Estilos libres (CSS, Tailwind...).
- Entrega el enlace a tu repositorio o un .zip.`,
        type: 'assignment',
        maxScore: 20,
        weight: 25,
        due: -5,
        graded: 0.6,
      },
      {
        unit: 1,
        title: 'Práctica: lista de tareas con useState',
        description: 'Implementa una lista de tareas (agregar, marcar como hecha y eliminar) usando `useState`. Se aceptan entregas tardías.',
        type: 'assignment',
        maxScore: 20,
        weight: 25,
        due: 3,
        allowLate: true,
        submitRate: 0.45,
      },
      {
        unit: 2,
        title: 'Proyecto final: app del clima',
        description: 'Construye una app que muestre el clima de una ciudad usando una API pública, con al menos **dos rutas** y manejo de errores.',
        type: 'project',
        maxScore: 100,
        weight: 35,
        due: 30,
      },
    ],
    announcements: [
      { title: '¡Bienvenidos al curso!', ago: 28, content: '¡Hola a todos! 🎉 Bienvenidos a **Desarrollo web con React**.\n\nCada semana se publicarán nuevas clases. Usen el foro para cualquier duda; responderé en menos de 24 horas.' },
      { title: 'Notas del cuestionario publicadas', ago: 15, content: 'Ya pueden ver su nota del *Cuestionario: JSX y componentes* en la sección **Mis notas**. El promedio del grupo fue muy bueno 👏' },
      { title: 'Recordatorio: la práctica de useState vence pronto', ago: 1, content: 'Recuerden que la **Práctica: lista de tareas con useState** vence en 3 días. Si tienen problemas, pregunten en el foro *Dudas de las actividades*.' },
    ],
    forums: [
      {
        title: 'Foro general',
        description: 'Presentaciones, dudas generales y recursos',
        threads: [
          {
            author: 'T', ago: 27, pinned: true, title: 'Bienvenida y normas del foro',
            content: 'Preséntense en este hilo: nombre, de dónde son y qué esperan aprender. 🙌\n\n**Normas:** respeto, buscar antes de preguntar y compartir código entre bloques de tres comillas.',
            posts: [
              { author: 0, content: '¡Hola! Soy de Medellín, trabajo como diseñadora y quiero aprender a programar mis propios prototipos.' },
              { author: 'C', content: 'Hola a todos, soy Carlos. Ya sé algo de JavaScript y quiero dar el salto a React.', replies: [{ author: 'T', content: '¡Bienvenido, Carlos! Con esa base vas a avanzar muy rápido.' }] },
              { author: 3, content: 'Saludos desde Lima. Estudio ingeniería de sistemas.' },
              { author: 5, content: 'Hola, soy desarrollador backend y quiero aprender frontend moderno.' },
            ],
          },
          {
            author: 2, ago: 20, title: 'Error: "Each child in a list should have a unique key"',
            content: 'Me aparece este warning en la consola al hacer un `map`:\n\n```jsx\n{tareas.map((t) => <li>{t.texto}</li>)}\n```\n\n¿Qué significa?',
            posts: [
              { author: 'T', content: 'React necesita una `key` estable para identificar cada elemento de la lista:\n\n```jsx\n{tareas.map((t) => <li key={t.id}>{t.texto}</li>)}\n```\n\nEvita usar el índice si la lista puede reordenarse.', replies: [{ author: 2, content: '¡Solucionado! Muchas gracias 🙏' }] },
              { author: 7, content: 'Me pasaba lo mismo, gracias por preguntar.' },
            ],
          },
          {
            author: 'C', ago: 9, title: '¿Vite o Create React App?',
            content: 'En algunos tutoriales usan `create-react-app`. ¿Por qué en el curso usamos Vite?',
            posts: [
              { author: 'T', content: 'Create React App ya no se recomienda: está sin mantenimiento. **Vite** arranca en milisegundos y es el estándar actual.' },
              { author: 9, content: 'Además el *hot reload* de Vite es muchísimo más rápido.' },
            ],
          },
        ],
      },
      {
        title: 'Dudas de las actividades',
        description: 'Preguntas sobre tareas, prácticas y el proyecto final',
        threads: [
          {
            author: 4, ago: 8, title: '¿Puedo usar Tailwind en la tarjeta de perfil?',
            content: 'El enunciado dice estilos libres, pero quería confirmar si se puede usar Tailwind.',
            posts: [{ author: 'T', content: 'Sí, ¡claro! Cualquier herramienta de estilos es válida.' }],
          },
          {
            author: 6, ago: 2, title: 'Práctica de useState: ¿guardar en localStorage?',
            content: '¿Suma puntos si las tareas se guardan en `localStorage`?',
            posts: [
              { author: 'T', content: 'No es obligatorio, pero es un muy buen extra. Les servirá para practicar `useEffect`. 😉' },
              { author: 'C', content: 'Buena idea, lo voy a intentar.' },
            ],
          },
        ],
      },
    ],
  },

  {
    slug: 'bases-de-datos-con-sql',
    title: 'Bases de datos con SQL',
    teacher: 'docente@elearning.com',
    category: 'Programación',
    status: 'published',
    start: -50,
    end: 20,
    students: 12,
    carlos: { progress: 1 },
    description: `Diseña bases de datos relacionales y domina las consultas **SQL** más usadas en el trabajo diario.

- Modelo entidad-relación y normalización
- \`SELECT\`, \`JOIN\`, \`GROUP BY\` y subconsultas
- Práctica con PostgreSQL`,
    units: [
      {
        title: 'Unidad 1: Modelo relacional',
        description: 'Cómo organizar la información en tablas',
        lessons: [
          { title: 'Tablas, filas y claves', minutes: 20, content: '## Tablas, filas y claves\n\n- **Clave primaria (PK):** identifica cada fila de forma única.\n- **Clave foránea (FK):** referencia la PK de otra tabla.\n\n```sql\nCREATE TABLE cursos (\n  id SERIAL PRIMARY KEY,\n  titulo VARCHAR(200) NOT NULL\n);\n```' },
          { title: 'Normalización', minutes: 30, content: '## Normalización\n\nProceso para **evitar datos duplicados** e inconsistencias.\n\n1. **1FN:** valores atómicos.\n2. **2FN:** sin dependencias parciales de la clave.\n3. **3FN:** sin dependencias transitivas.', materials: [{ title: 'Guía de normalización', type: 'link', url: 'https://es.wikipedia.org/wiki/Normalizaci%C3%B3n_de_bases_de_datos' }] },
        ],
      },
      {
        title: 'Unidad 2: Consultas SQL',
        description: 'Extraer y combinar información',
        lessons: [
          { title: 'SELECT y WHERE', minutes: 25, content: '## SELECT y WHERE\n\n```sql\nSELECT nombre, email\nFROM usuarios\nWHERE activo = true\nORDER BY nombre;\n```' },
          { title: 'JOIN entre tablas', minutes: 35, content: '## JOIN\n\n| Tipo | Devuelve |\n|------|----------|\n| `INNER JOIN` | Solo filas con coincidencia |\n| `LEFT JOIN` | Todas las de la izquierda |\n| `RIGHT JOIN` | Todas las de la derecha |\n\n```sql\nSELECT c.titulo, u.nombre AS docente\nFROM cursos c\nJOIN usuarios u ON u.id = c.docente_id;\n```' },
          { title: 'Agrupaciones con GROUP BY', minutes: 30, content: '## GROUP BY\n\n```sql\nSELECT curso_id, COUNT(*) AS inscritos\nFROM inscripciones\nGROUP BY curso_id\nHAVING COUNT(*) > 10;\n```\n\n`HAVING` filtra **después** de agrupar; `WHERE`, **antes**.' },
        ],
      },
    ],
    activities: [
      {
        unit: 0, title: 'Cuestionario: modelo relacional', type: 'quiz', maxScore: 10, weight: 20, due: -35,
        description: 'Preguntas sobre claves y normalización.',
        questions: [
          { statement: '¿Qué identifica de forma única cada fila de una tabla?', type: 'multiple_choice', options: ['La clave foránea', 'La clave primaria', 'El índice', 'La vista'], correct: 1 },
          { statement: 'La normalización busca evitar datos duplicados.', type: 'true_false', correct: true },
          { statement: '¿Qué forma normal exige valores atómicos? (escribe por ejemplo 2FN)', type: 'short_answer', correct: ['1FN', '1NF', 'primera forma normal'] },
        ],
      },
      {
        unit: 0, title: 'Diseño del modelo de una biblioteca', type: 'assignment', maxScore: 20, weight: 25, due: -21,
        description: 'Diseña el modelo entidad-relación de una biblioteca (libros, autores, socios y préstamos) y justifica las claves.',
      },
      {
        unit: 1, title: 'Examen parcial de consultas', type: 'exam', maxScore: 20, weight: 30, due: -7,
        description: 'Examen en línea sobre SELECT, JOIN y GROUP BY.',
        questions: [
          { statement: '¿Qué JOIN devuelve todas las filas de la tabla izquierda?', type: 'multiple_choice', options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN'], correct: 1, points: 2 },
          { statement: 'HAVING filtra los resultados antes de agrupar.', type: 'true_false', correct: false, points: 2 },
          { statement: '¿Qué función cuenta filas?', type: 'short_answer', correct: ['COUNT', 'COUNT(*)'], points: 2 },
          { statement: '¿Qué cláusula ordena los resultados?', type: 'multiple_choice', options: ['GROUP BY', 'ORDER BY', 'SORT BY'], correct: 1, points: 2 },
        ],
      },
      {
        unit: 1, title: 'Proyecto: base de datos de una tienda', type: 'project', maxScore: 100, weight: 25, due: 10,
        description: 'Crea el esquema y 10 consultas útiles para una tienda en línea. Entrega el script `.sql`.',
        submitRate: 0.25,
      },
    ],
    announcements: [
      { title: 'Inicio del curso', ago: 50, content: 'Bienvenidos. Instalen **PostgreSQL** o creen una cuenta gratuita en un servicio en la nube para practicar.' },
      { title: 'Resultados del examen parcial', ago: 5, content: 'Las notas del examen parcial ya están disponibles. ¡Felicitaciones a quienes superaron los 16 puntos!' },
    ],
    forums: [
      {
        title: 'Foro general',
        description: 'Dudas sobre SQL y modelado',
        threads: [
          {
            author: 1, ago: 30, title: '¿Diferencia entre INNER JOIN y LEFT JOIN?',
            content: 'No entiendo bien cuándo usar uno u otro.',
            posts: [
              { author: 'T', content: 'Usa `LEFT JOIN` cuando quieras conservar todas las filas de la tabla principal aunque no tengan coincidencias (por ejemplo, cursos sin inscritos).' },
              { author: 'C', content: 'A mí me ayudó dibujar los diagramas de Venn.', replies: [{ author: 1, content: '¡Buena idea! Ya lo entendí.' }] },
            ],
          },
          {
            author: 'T', ago: 40, pinned: true, title: 'Recursos para practicar SQL',
            content: 'Comparto ejercicios recomendados:\n\n- [SQLBolt](https://sqlbolt.com)\n- [PostgreSQL Tutorial](https://www.postgresqltutorial.com)',
            posts: [{ author: 4, content: 'SQLBolt está buenísimo, gracias.' }],
          },
        ],
      },
    ],
  },

  {
    slug: 'python-para-analisis-de-datos',
    title: 'Python para análisis de datos',
    teacher: 'diego.fernandez@elearning.com',
    category: 'Ciencia de datos',
    status: 'published',
    start: -21,
    end: 49,
    students: 15,
    carlos: { progress: 0.4 },
    description: 'Aprende **Python** desde cero orientado al análisis de datos con **pandas** y **matplotlib**. Trabajaremos con datasets reales.',
    units: [
      {
        title: 'Unidad 1: Primeros pasos con Python',
        description: 'Entorno de trabajo y fundamentos',
        lessons: [
          { title: 'Instalación y Jupyter Notebook', minutes: 20, content: '## Entorno de trabajo\n\n1. Instala **Python 3.12** o superior.\n2. Instala Jupyter: `pip install notebook`.\n3. Ejecuta `jupyter notebook` y crea tu primer cuaderno.', materials: [{ title: 'Descargar Python', type: 'link', url: 'https://www.python.org/downloads/' }] },
          { title: 'Tipos y estructuras de datos', minutes: 30, content: '## Estructuras de datos\n\n```python\nnotas = [4.5, 3.8, 5.0]\nestudiante = {"nombre": "Ana", "edad": 21}\npromedio = sum(notas) / len(notas)\n```' },
        ],
      },
      {
        title: 'Unidad 2: Análisis con pandas',
        description: 'Cargar, limpiar y visualizar datos',
        lessons: [
          { title: 'Series y DataFrames', minutes: 30, content: '## pandas\n\n```python\nimport pandas as pd\ndf = pd.read_csv("ventas.csv")\ndf.head()\ndf.describe()\n```' },
          { title: 'Limpieza de datos', minutes: 35, content: '## Limpieza\n\n- `df.isna().sum()` → valores faltantes\n- `df.dropna()` / `df.fillna(0)`\n- `df.drop_duplicates()`' },
          { title: 'Visualización con matplotlib', minutes: 30, content: '## Gráficos\n\n```python\ndf.groupby("mes")["total"].sum().plot(kind="bar")\n```' },
        ],
      },
    ],
    activities: [
      {
        unit: 0, title: 'Cuestionario: Python básico', type: 'quiz', maxScore: 10, weight: 20, due: -10,
        description: 'Tipos de datos, listas y diccionarios.',
        questions: [
          { statement: '¿Qué estructura usa pares clave-valor?', type: 'multiple_choice', options: ['Lista', 'Tupla', 'Diccionario', 'Conjunto'], correct: 2 },
          { statement: 'En Python, las listas son inmutables.', type: 'true_false', correct: false },
          { statement: '¿Qué función devuelve la cantidad de elementos de una lista?', type: 'short_answer', correct: ['len', 'len()'] },
        ],
      },
      {
        unit: 1, title: 'Análisis exploratorio de un dataset', type: 'assignment', maxScore: 20, weight: 40, due: 2,
        description: 'Elige un dataset público, cárgalo con pandas, límpialo y responde 3 preguntas con gráficos. Entrega el notebook.',
        submitRate: 0.55,
      },
      {
        unit: 1, title: 'Cuestionario: pandas', type: 'quiz', maxScore: 10, weight: 40, due: 12,
        description: 'Series, DataFrames y limpieza de datos.',
        questions: [
          { statement: '¿Qué método muestra las primeras filas de un DataFrame?', type: 'multiple_choice', options: ['first()', 'head()', 'top()'], correct: 1 },
          { statement: '`dropna()` elimina las filas con valores faltantes.', type: 'true_false', correct: true },
        ],
      },
    ],
    announcements: [
      { title: 'Bienvenida', ago: 21, content: '¡Bienvenidos! En la primera clase verán cómo instalar todo lo necesario.' },
      { title: 'Sesión en vivo de dudas', ago: 3, content: 'Este jueves a las 7 p. m. haremos una sesión en vivo para resolver dudas del análisis exploratorio.' },
    ],
    forums: [
      {
        title: 'Foro general',
        description: 'Dudas del curso',
        threads: [
          {
            author: 3, ago: 18, title: 'No me abre Jupyter en Windows',
            content: 'Al ejecutar `jupyter notebook` me dice que el comando no se reconoce.',
            posts: [
              { author: 'T', content: 'Prueba con `python -m notebook`. Si funciona, falta añadir la carpeta *Scripts* de Python al PATH.', replies: [{ author: 3, content: '¡Funcionó! Gracias.' }] },
            ],
          },
          {
            author: 'C', ago: 6, title: 'Datasets interesantes para practicar',
            content: '¿Alguien conoce datasets en español para el análisis exploratorio?',
            posts: [
              { author: 'T', content: 'Los portales de datos abiertos de cada país son una gran fuente (datos.gov.co, datos.gob.mx, etc.).' },
              { author: 8, content: 'Yo voy a usar uno de accidentes de tránsito, está muy completo.' },
            ],
          },
        ],
      },
    ],
  },

  {
    slug: 'calculo-diferencial',
    title: 'Cálculo diferencial',
    teacher: 'andres.morales@elearning.com',
    category: 'Matemáticas',
    status: 'published',
    start: -35,
    end: 49,
    students: 14,
    description: 'Domina **límites** y **derivadas** con explicaciones paso a paso y muchos ejercicios resueltos.',
    units: [
      {
        title: 'Unidad 1: Límites',
        description: 'La base del cálculo',
        lessons: [
          { title: 'Concepto de límite', minutes: 25, content: '## Límite\n\nDecimos que **lím (x→a) f(x) = L** si f(x) se acerca a L cuando x se acerca a a.\n\nEjemplo: **lím (x→2) (3x + 1) = 7**.' },
          { title: 'Límites laterales y continuidad', minutes: 30, content: '## Continuidad\n\nUna función es continua en *a* si:\n\n1. f(a) existe\n2. El límite existe\n3. Ambos coinciden' },
        ],
      },
      {
        title: 'Unidad 2: Derivadas',
        description: 'Tasa de cambio instantánea',
        lessons: [
          { title: 'Definición de derivada', minutes: 30, content: '## Derivada\n\n```\nf′(x) = lím (h→0) [ f(x + h) − f(x) ] / h\n```\n\nRepresenta la **pendiente de la recta tangente**.' },
          { title: 'Reglas de derivación', minutes: 35, content: '## Reglas básicas\n\n| Función | Derivada |\n|---|---|\n| xⁿ | n·xⁿ⁻¹ |\n| sen x | cos x |\n| eˣ | eˣ |' },
          { title: 'Regla de la cadena', minutes: 30, content: '## Regla de la cadena\n\n**(f ∘ g)′(x) = f′(g(x)) · g′(x)**' },
        ],
      },
    ],
    activities: [
      { unit: 0, title: 'Taller 1: límites', type: 'assignment', maxScore: 5, weight: 20, due: -20, description: 'Resuelve los 10 ejercicios del taller y sube una foto o PDF con el procedimiento.' },
      {
        unit: 0, title: 'Cuestionario: continuidad', type: 'quiz', maxScore: 5, weight: 20, due: -8, description: 'Preguntas rápidas sobre continuidad.',
        questions: [
          { statement: 'Si el límite de f en a no existe, f es continua en a.', type: 'true_false', correct: false },
          { statement: '¿Cuánto vale el límite de 3x + 1 cuando x tiende a 2?', type: 'short_answer', correct: ['7'] },
          { statement: '¿Cuántas condiciones debe cumplir una función para ser continua en un punto?', type: 'multiple_choice', options: ['1', '2', '3', '4'], correct: 2 },
        ],
      },
      { unit: 1, title: 'Examen parcial', type: 'exam', maxScore: 5, weight: 35, due: 6, description: 'Examen escrito sobre límites y derivadas. Sube el PDF con tu desarrollo.' },
      { unit: 1, title: 'Taller 2: derivadas', type: 'assignment', maxScore: 5, weight: 25, due: 13, description: 'Ejercicios de reglas de derivación y regla de la cadena.' },
    ],
    announcements: [
      { title: 'Bienvenidos a Cálculo', ago: 35, content: 'Les recomiendo tener a mano un cuaderno exclusivo para el curso. ¡Empezamos!' },
      { title: 'Fecha del examen parcial', ago: 4, content: 'El **examen parcial** se entrega en 6 días. Incluye toda la Unidad 1 y las reglas de derivación.' },
    ],
    forums: [
      {
        title: 'Dudas de ejercicios',
        description: 'Comparte tu procedimiento y resuelve dudas',
        threads: [
          {
            author: 2, ago: 22, title: '¿Cómo resolver límites con indeterminación 0/0?',
            content: 'En el ejercicio 7 del taller me queda 0/0. ¿Qué hago?',
            posts: [
              { author: 'T', content: 'Intenta **factorizar** el numerador y simplificar el factor común. Si hay raíces, multiplica por el conjugado.' },
              { author: 6, content: 'A mí me salió factorizando como diferencia de cuadrados.', replies: [{ author: 2, content: '¡Eso era! Gracias.' }] },
            ],
          },
        ],
      },
    ],
  },

  {
    slug: 'estadistica-basica',
    title: 'Estadística básica',
    teacher: 'andres.morales@elearning.com',
    category: 'Matemáticas',
    status: 'published',
    start: -14,
    end: 56,
    students: 10,
    description: 'Estadística descriptiva y probabilidad para la vida diaria y el trabajo.',
    units: [
      {
        title: 'Unidad 1: Estadística descriptiva',
        lessons: [
          { title: 'Media, mediana y moda', minutes: 20, content: '## Tendencia central\n\n- **Media:** promedio\n- **Mediana:** valor central\n- **Moda:** valor más frecuente' },
          { title: 'Medidas de dispersión', minutes: 25, content: '## Dispersión\n\nLa **desviación estándar** mide cuánto se alejan los datos de la media.' },
        ],
      },
      {
        title: 'Unidad 2: Probabilidad',
        lessons: [{ title: 'Probabilidad básica', minutes: 30, content: '## Probabilidad\n\n**P(A) = casos favorables / casos posibles**' }],
      },
    ],
    activities: [
      {
        unit: 0, title: 'Cuestionario: tendencia central', type: 'quiz', maxScore: 10, weight: 40, due: -3, description: 'Media, mediana y moda.',
        questions: [
          { statement: '¿Cuál es la mediana de 2, 5, 9?', type: 'short_answer', correct: ['5'] },
          { statement: 'La moda es el valor más frecuente.', type: 'true_false', correct: true },
          { statement: '¿Qué medida se ve más afectada por valores extremos?', type: 'multiple_choice', options: ['Media', 'Mediana', 'Moda'], correct: 0 },
        ],
      },
      { unit: 0, title: 'Informe descriptivo', type: 'assignment', maxScore: 20, weight: 60, due: 9, description: 'Analiza un conjunto de datos de tu elección con las medidas vistas.' },
    ],
    announcements: [{ title: 'Inicio del curso', ago: 14, content: 'Bienvenidos a Estadística básica. ¡Mucho éxito!' }],
    forums: [
      {
        title: 'Foro general',
        description: 'Preguntas y discusión',
        threads: [
          { author: 0, ago: 5, title: '¿Cuándo usar la mediana en lugar de la media?', content: 'Tengo esa duda con el cuestionario.', posts: [{ author: 'T', content: 'Cuando hay valores atípicos (por ejemplo, salarios), la mediana representa mejor al grupo.' }] },
        ],
      },
    ],
  },

  {
    slug: 'diseno-ux-ui',
    title: 'Diseño UX/UI desde cero',
    teacher: 'sofia.ramirez@elearning.com',
    category: 'Diseño',
    status: 'published',
    start: -25,
    end: 45,
    students: 13,
    carlos: { progress: 0.5 },
    description: 'Aprende a investigar usuarios, diseñar interfaces atractivas y crear **prototipos** interactivos en Figma.',
    units: [
      {
        title: 'Unidad 1: Introducción a UX',
        lessons: [
          { title: '¿Qué es la experiencia de usuario?', minutes: 20, content: '## UX vs UI\n\n- **UX:** cómo se *siente* usar un producto.\n- **UI:** cómo se *ve* la interfaz.\n\nAmbas trabajan juntas para crear productos útiles y agradables.' },
          { title: 'Investigación con usuarios', minutes: 30, content: '## Métodos de investigación\n\n1. Entrevistas\n2. Encuestas\n3. Pruebas de usabilidad\n\n> "Tú no eres tu usuario."' },
        ],
      },
      {
        title: 'Unidad 2: Diseño de interfaces',
        lessons: [
          { title: 'Principios de diseño visual', minutes: 25, content: '## Principios\n\n- **Jerarquía**\n- **Contraste**\n- **Alineación**\n- **Espacio en blanco**' },
          { title: 'Prototipado en Figma', minutes: 40, content: '## Figma\n\nCrea *frames*, usa **componentes** y conecta pantallas en modo *Prototype*.', materials: [{ title: 'Figma (gratis)', type: 'link', url: 'https://www.figma.com' }] },
        ],
      },
    ],
    activities: [
      { unit: 0, title: 'Entrevistas a usuarios', type: 'assignment', maxScore: 10, weight: 30, due: -12, description: 'Entrevista a 3 personas sobre una app que usen a diario y resume los hallazgos.' },
      {
        unit: 1, title: 'Cuestionario: principios de diseño', type: 'quiz', maxScore: 10, weight: 20, due: -4, description: 'Principios de diseño visual.',
        questions: [
          { statement: '¿Qué principio ayuda a destacar lo más importante?', type: 'multiple_choice', options: ['Repetición', 'Jerarquía', 'Proximidad'], correct: 1 },
          { statement: 'El espacio en blanco es espacio desperdiciado.', type: 'true_false', correct: false },
          { statement: 'UX se refiere principalmente a cómo se ve la interfaz.', type: 'true_false', correct: false },
        ],
      },
      { unit: 1, title: 'Prototipo de una app', type: 'project', maxScore: 50, weight: 50, due: 8, description: 'Diseña y prototipa en Figma al menos 4 pantallas de una app. Comparte el enlace.', submitRate: 0.3 },
    ],
    announcements: [
      { title: '¡Bienvenidos!', ago: 25, content: 'Creen una cuenta gratuita en Figma antes de la Unidad 2.' },
      { title: 'Ejemplos de buenos prototipos', ago: 6, content: 'Les dejé en el foro algunos ejemplos de prototipos de cursos anteriores para inspirarse ✨' },
    ],
    forums: [
      {
        title: 'Foro general',
        description: 'Inspiración, dudas y feedback',
        threads: [
          { author: 'T', ago: 6, pinned: true, title: 'Comparte tu moodboard', content: 'Suban aquí su moodboard para el prototipo y comenten los de sus compañeros 🎨', posts: [{ author: 'C', content: 'El mío va con tonos verdes, es una app para cuidar plantas 🌱', replies: [{ author: 'T', content: '¡Me encanta la idea, Carlos! Cuida el contraste del texto.' }] }, { author: 3, content: 'Yo haré una app de recetas.' }] },
          { author: 5, ago: 15, title: '¿Figma o Penpot?', content: '¿Puedo usar Penpot en lugar de Figma?', posts: [{ author: 'T', content: 'Sí, Penpot es una excelente alternativa de código abierto.' }] },
        ],
      },
    ],
  },

  {
    slug: 'ingles-intermedio-b1',
    title: 'Inglés intermedio B1',
    teacher: 'valentina.castro@elearning.com',
    category: 'Idiomas',
    status: 'published',
    start: -30,
    end: 60,
    students: 18,
    carlos: { progress: 0.5 },
    description: 'Mejora tu inglés con gramática práctica, *writing* y *speaking*. Ideal si ya tienes un nivel A2.',
    units: [
      {
        title: 'Unit 1: Present & past',
        lessons: [
          { title: 'Present perfect', minutes: 25, content: '## Present perfect\n\n**have/has + past participle**\n\n- I *have visited* London twice.\n- She *has never tried* sushi.' },
          { title: 'Past simple vs present perfect', minutes: 30, content: '## Past simple vs present perfect\n\n| Past simple | Present perfect |\n|---|---|\n| I went to Paris **in 2020**. | I have been to Paris. |' },
        ],
      },
      {
        title: 'Unit 2: Future & conditionals',
        lessons: [
          { title: 'Future forms', minutes: 25, content: '## Future forms\n\n- **will** → decisiones espontáneas\n- **going to** → planes\n- **present continuous** → citas acordadas' },
          { title: 'First conditional', minutes: 20, content: '## First conditional\n\n*If it rains, I will stay at home.*' },
        ],
      },
    ],
    activities: [
      {
        unit: 0, title: 'Quiz: present perfect', type: 'quiz', maxScore: 10, weight: 20, due: -16, description: 'Choose the correct option.',
        questions: [
          { statement: 'She ___ never been to Japan.', type: 'multiple_choice', options: ['have', 'has', 'is'], correct: 1 },
          { statement: '"I have visited Rome in 2019" is correct.', type: 'true_false', correct: false },
          { statement: 'Past participle of "go":', type: 'short_answer', correct: ['gone'] },
        ],
      },
      { unit: 0, title: 'Writing: my last holiday', type: 'assignment', maxScore: 10, weight: 30, due: -3, allowLate: true, graded: 0.5, description: 'Write 150 words about your last holiday using past simple and present perfect.' },
      {
        unit: 1, title: 'Quiz: future forms', type: 'quiz', maxScore: 10, weight: 20, due: 4, description: 'Will, going to or present continuous?', submitRate: 0.4,
        questions: [
          { statement: 'Look at those clouds! It ___ rain.', type: 'multiple_choice', options: ['will', 'is going to', 'rains'], correct: 1 },
          { statement: 'If it rains, I ___ stay at home.', type: 'short_answer', correct: ['will', "'ll"] },
        ],
      },
      { unit: 1, title: 'Speaking: video presentation', type: 'assignment', maxScore: 10, weight: 30, due: 18, description: 'Record a 2-minute video talking about your plans for next year.' },
    ],
    announcements: [
      { title: 'Welcome to B1!', ago: 30, content: 'Welcome everyone! 🇬🇧 Remember: practice a little **every day**.' },
      { title: 'Writing feedback', ago: 1, content: 'I am correcting your writings. You will see the feedback in **Mis notas** this week.' },
    ],
    forums: [
      {
        title: 'Practice corner',
        description: 'Practice your English with classmates',
        threads: [
          {
            author: 'T', ago: 10, pinned: true, title: "Let's practice: what have you done this week?",
            content: 'Answer using the **present perfect**. Example: *I have finished a book.*',
            posts: [
              { author: 0, content: 'I have started a new job! 😄' },
              { author: 'C', content: 'I have watched two movies and I have cooked lasagna.', replies: [{ author: 'T', content: 'Great sentences, Carlos! 👏' }] },
              { author: 4, content: 'I have went to the gym three times.', replies: [{ author: 'T', content: 'Almost! *I have **gone** to the gym.* 😉' }, { author: 4, content: 'Oh, thanks! I have gone 😅' }] },
              { author: 9, content: 'I have read two chapters of my English book.' },
            ],
          },
        ],
      },
    ],
  },

  {
    slug: 'marketing-digital',
    title: 'Marketing digital para emprendedores',
    teacher: 'sofia.ramirez@elearning.com',
    category: 'Negocios',
    status: 'published',
    start: -10,
    end: 50,
    students: 11,
    description: 'Atrae clientes con estrategias de contenido, redes sociales y embudos de conversión.',
    units: [
      {
        title: 'Unidad 1: Fundamentos',
        lessons: [
          { title: 'El embudo de conversión', minutes: 20, content: '## Embudo\n\n1. **Atracción**\n2. **Consideración**\n3. **Conversión**\n4. **Fidelización**' },
          { title: 'Buyer persona', minutes: 25, content: '## Buyer persona\n\nRepresentación semificticia de tu cliente ideal: edad, objetivos, problemas y canales que usa.' },
        ],
      },
      { title: 'Unidad 2: Redes sociales', lessons: [{ title: 'Estrategia de contenidos', minutes: 30, content: '## Contenidos\n\nRegla 80/20: 80 % valor, 20 % promoción.' }] },
    ],
    activities: [
      { unit: 0, title: 'Define tu buyer persona', type: 'assignment', maxScore: 10, weight: 50, due: 5, description: 'Crea la ficha del buyer persona de tu emprendimiento.', submitRate: 0.35 },
      {
        unit: 0, title: 'Cuestionario: embudo de conversión', type: 'quiz', maxScore: 10, weight: 50, due: 12, description: 'Etapas del embudo.',
        questions: [
          { statement: '¿Cuál es la primera etapa del embudo?', type: 'multiple_choice', options: ['Conversión', 'Atracción', 'Fidelización'], correct: 1 },
          { statement: 'La regla 80/20 recomienda 80 % de contenido promocional.', type: 'true_false', correct: false },
        ],
      },
    ],
    announcements: [{ title: 'Bienvenida', ago: 10, content: 'Piensen desde ya en el emprendimiento (real o imaginario) con el que trabajarán durante el curso.' }],
    forums: [
      {
        title: 'Foro general',
        description: 'Comparte tu emprendimiento',
        threads: [{ author: 1, ago: 4, title: 'Mi emprendimiento: café de especialidad', content: '¿Qué redes recomiendan para vender café en línea?', posts: [{ author: 'T', content: 'Instagram y TikTok funcionan muy bien para productos visuales como el café ☕' }, { author: 3, content: '¡Yo te compraría! 😄' }] }],
      },
    ],
  },

  {
    slug: 'machine-learning-desde-cero',
    title: 'Machine Learning desde cero',
    teacher: 'diego.fernandez@elearning.com',
    category: 'Ciencia de datos',
    status: 'draft',
    start: 20,
    end: 90,
    students: 0,
    description: 'Curso en preparación: regresión, clasificación y evaluación de modelos con scikit-learn.',
    units: [
      {
        title: 'Unidad 1: ¿Qué es el machine learning?',
        lessons: [
          { title: 'Tipos de aprendizaje', minutes: 20, published: false, content: '## Tipos\n\n- Supervisado\n- No supervisado\n- Por refuerzo' },
          { title: 'Tu primer modelo con scikit-learn', minutes: 35, published: false, content: '*(En preparación)*' },
        ],
      },
    ],
    activities: [],
    announcements: [],
    forums: [],
  },

  {
    slug: 'excel-para-principiantes',
    title: 'Excel para principiantes',
    teacher: 'andres.morales@elearning.com',
    category: 'Negocios',
    status: 'archived',
    start: -120,
    end: -30,
    students: 8,
    allCompleted: true,
    description: 'Fórmulas, tablas y gráficos básicos en Excel. *(Edición anterior, archivada.)*',
    units: [
      {
        title: 'Unidad 1: Lo esencial',
        lessons: [
          { title: 'Fórmulas básicas', minutes: 20, content: '## Fórmulas\n\n`=SUMA(A1:A10)`, `=PROMEDIO(B2:B20)`' },
          { title: 'Tablas y gráficos', minutes: 25, content: '## Tablas\n\nInsertar → Tabla, y luego Insertar → Gráfico recomendado.' },
        ],
      },
    ],
    activities: [{ unit: 0, title: 'Práctica final', type: 'assignment', maxScore: 10, weight: 100, due: -40, description: 'Crea una hoja de presupuesto mensual con gráficos.' }],
    announcements: [{ title: 'Curso finalizado', ago: 30, content: '¡Gracias a todos por participar! Las notas finales ya están publicadas.' }],
    forums: [],
  },
];

module.exports = { TEACHERS, STUDENTS, CATEGORIES, COURSES, FEEDBACK, SUBMISSION_TEXTS };
