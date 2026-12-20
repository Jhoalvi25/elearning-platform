import { BookOpen, Compass, LayoutDashboard, Library, Tags, UserRound, Users } from 'lucide-react';

// Menú lateral por rol
const home = { to: '/', label: 'Inicio', icon: LayoutDashboard, end: true };
const catalog = { to: '/catalog', label: 'Catálogo', icon: Compass };
const profile = { to: '/profile', label: 'Mi perfil', icon: UserRound };

export const NAVIGATION = {
  admin: [
    home,
    { to: '/my-courses', label: 'Cursos', icon: Library },
    { to: '/admin/users', label: 'Usuarios', icon: Users },
    { to: '/admin/categories', label: 'Categorías', icon: Tags },
    catalog,
    profile,
  ],
  teacher: [home, { to: '/my-courses', label: 'Mis cursos', icon: BookOpen }, catalog, profile],
  student: [home, { to: '/my-courses', label: 'Mis cursos', icon: BookOpen }, catalog, profile],
};

// A dónde lleva una tarjeta de curso según el rol
export const courseLink = (course, role) =>
  role === 'student' ? `/courses/${course.slug}` : `/manage/courses/${course.id}`;
