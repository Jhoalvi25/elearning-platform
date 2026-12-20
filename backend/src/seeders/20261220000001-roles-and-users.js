'use strict';

const bcrypt = require('bcryptjs');

// Contraseña de los usuarios de prueba (¡cámbiala en producción!)
const DEMO_PASSWORD = 'Password123!';

const USERS = [
  { first_name: 'Admin', last_name: 'Sistema', email: 'admin@elearning.com', role: 'admin' },
  { first_name: 'Laura', last_name: 'Gómez', email: 'docente@elearning.com', role: 'teacher' },
  { first_name: 'Carlos', last_name: 'Pérez', email: 'estudiante@elearning.com', role: 'student' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert('roles', [
      { name: 'admin', description: 'Administrador de la plataforma', created_at: now, updated_at: now },
      { name: 'teacher', description: 'Docente: crea cursos, actividades y califica', created_at: now, updated_at: now },
      { name: 'student', description: 'Estudiante: se inscribe, entrega y participa', created_at: now, updated_at: now },
    ], { ignoreDuplicates: true }); // idempotente: si ya existen, no falla

    const [roles] = await queryInterface.sequelize.query('SELECT id, name FROM roles');
    const roleId = Object.fromEntries(roles.map((r) => [r.name, r.id]));
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

    await queryInterface.bulkInsert(
      'users',
      USERS.map(({ role, ...u }) => ({
        ...u,
        password: hash,
        role_id: roleId[role],
        is_active: true,
        created_at: now,
        updated_at: now,
      })),
      { ignoreDuplicates: true }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', { email: { [Sequelize.Op.in]: USERS.map((u) => u.email) } });
    await queryInterface.bulkDelete('roles', { name: { [Sequelize.Op.in]: ['admin', 'teacher', 'student'] } });
  },
};
