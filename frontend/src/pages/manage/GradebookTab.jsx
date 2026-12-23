import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Download, Table2 } from 'lucide-react';
import { gradesApi } from '../../api/activities';
import { activityKeys } from '../../hooks/useActivityQueries';
import { formatNumber, scoreColor } from '../../lib/activities';
import { fullName } from '../../lib/format';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import StatCard from '../../components/ui/StatCard';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

// CSV con ";" y BOM: Excel en español lo abre directamente con acentos y columnas correctas
const csvCell = (v) => {
  const s = v === null || v === undefined ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function exportCsv(book) {
  const header = ['Apellidos', 'Nombre', 'Email', ...book.activities.map((a) => `${a.title} (/${a.maxScore})`), 'Nota final', 'Media actual', 'Progreso %'];
  const rows = book.students.map((s) => [
    s.student.lastName,
    s.student.firstName,
    s.student.email,
    ...s.items.map((i) => i.score),
    s.finalGrade,
    s.currentAverage,
    s.progress,
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `calificaciones-${book.course.title.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.csv` });
  link.click();
  URL.revokeObjectURL(url);
}

// Pestaña "Calificaciones": libro de notas del curso (actividades publicadas)
export default function GradebookTab({ course }) {
  const { data: book, isPending, error, refetch } = useQuery({
    queryKey: activityKeys.gradebook(course.id),
    queryFn: () => gradesApi.gradebook(course.id),
  });

  if (isPending) return <Spinner className="py-16" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  const usesWeights = book.totalWeight > 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Estudiantes" value={book.summary.students} />
        <StatCard label="Actividades evaluables" value={book.activities.length} hint="Solo las publicadas" />
        <StatCard label="Nota final media" value={formatNumber(book.summary.averageFinalGrade)} hint="Sobre 100" />
      </div>

      {usesWeights && book.totalWeight !== 100 && (
        <Alert type="warning">
          Los pesos de las actividades publicadas suman {formatNumber(book.totalWeight)}%. La nota final se calcula sobre ese total; ajústalos para que sumen 100%.
        </Alert>
      )}

      <Card
        padded={false}
        title="Libro de calificaciones"
        description={usesWeights ? 'Nota final = media ponderada por peso (lo no calificado cuenta 0).' : 'Sin pesos: la nota final es la media simple de los porcentajes.'}
        action={
          <Button variant="secondary" size="sm" icon={Download} disabled={!book.students.length} onClick={() => exportCsv(book)}>
            Exportar CSV
          </Button>
        }
      >
        {book.students.length === 0 || book.activities.length === 0 ? (
          <EmptyState
            icon={Table2}
            title={book.students.length === 0 ? 'Sin estudiantes inscritos' : 'Sin actividades publicadas'}
            description="El libro se completará cuando haya estudiantes y actividades publicadas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-left font-medium uppercase tracking-wide">Estudiante</th>
                  {book.activities.map((a) => (
                    <th key={a.id} className="min-w-28 px-3 py-3 text-right font-medium">
                      <Link to={`/manage/activities/${a.id}`} className="line-clamp-2 text-slate-700 hover:text-indigo-700" title={a.title}>
                        {a.title}
                      </Link>
                      <span className="font-normal">
                        /{formatNumber(a.maxScore)}
                        {usesWeights && ` · ${formatNumber(a.weight)}%`}
                      </span>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide">Media actual</th>
                  <th className="px-4 py-3 text-right font-medium uppercase tracking-wide">Nota final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {book.students.map((s) => (
                  <tr key={s.student.id} className="hover:bg-slate-50">
                    <td className="sticky left-0 bg-surface px-4 py-3">
                      <p className="whitespace-nowrap font-medium text-slate-900">{fullName(s.student)}</p>
                      <p className="text-xs text-slate-500">Progreso {Math.round(s.progress)}%</p>
                    </td>
                    {s.items.map((i) => (
                      <td key={i.activityId} className={`px-3 py-3 text-right tabular-nums ${scoreColor(i.percentage)}`} title={i.feedback ?? undefined}>
                        {i.score === null ? '—' : formatNumber(i.score)}
                      </td>
                    ))}
                    <td className={`px-4 py-3 text-right tabular-nums ${scoreColor(s.currentAverage)}`}>
                      {s.currentAverage === null ? '—' : `${formatNumber(s.currentAverage)}%`}
                    </td>
                    <td className={`px-4 py-3 text-right text-base font-semibold tabular-nums ${scoreColor(s.finalGrade)}`} data-testid="final-grade">
                      {formatNumber(s.finalGrade)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
