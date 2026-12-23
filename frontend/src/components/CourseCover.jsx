import { BarChart3, BookOpen, Briefcase, Code2, Languages, Palette, Sigma } from 'lucide-react';

// Estilos de portada por defecto (clases completas para que Tailwind las detecte)
const THEMES = [
  { match: /program|desarroll|web|software/i, icon: Code2, bg: 'from-indigo-500 to-violet-600' },
  { match: /matem|estad|cálculo|calculo/i, icon: Sigma, bg: 'from-sky-500 to-blue-700' },
  { match: /diseñ|ux|ui|arte/i, icon: Palette, bg: 'from-pink-500 to-rose-600' },
  { match: /datos|data|analít|analit/i, icon: BarChart3, bg: 'from-emerald-500 to-teal-700' },
  { match: /idioma|inglés|ingles|lengua/i, icon: Languages, bg: 'from-amber-400 to-orange-600' },
  { match: /negocio|marketing|empres|finanz/i, icon: Briefcase, bg: 'from-fuchsia-500 to-purple-700' },
];
const FALLBACK = [
  { icon: BookOpen, bg: 'from-indigo-500 to-violet-500' },
  { icon: BookOpen, bg: 'from-cyan-500 to-blue-600' },
  { icon: BookOpen, bg: 'from-lime-500 to-emerald-600' },
];

const themeFor = (course) => {
  const byCategory = THEMES.find((t) => t.match.test(course.category?.name ?? ''));
  return byCategory ?? FALLBACK[(course.id ?? 0) % FALLBACK.length];
};

/**
 * Portada del curso: la imagen subida o, si no hay, un degradado con un icono
 * según la categoría (así el catálogo no se ve todo igual).
 */
export default function CourseCover({ course, className = 'aspect-video', iconClassName = 'size-10' }) {
  const { icon: Icon, bg } = themeFor(course);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${bg} ${className}`}>
      {course.thumbnailUrl ? (
        <img src={course.thumbnailUrl} alt="" className="size-full object-cover" />
      ) : (
        <>
          <div className="absolute -right-6 -top-8 size-32 rounded-full bg-white/10" />
          <div className="absolute -bottom-10 left-6 size-24 rounded-full bg-white/10" />
          <div className="relative flex size-full items-center justify-center">
            <Icon className={`${iconClassName} text-white/80`} strokeWidth={1.5} />
          </div>
        </>
      )}
    </div>
  );
}
