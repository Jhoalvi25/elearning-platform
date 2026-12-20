import { useState } from 'react';
import { Users } from 'lucide-react';
import { SUBMISSION_STATUS, formatDateTime, formatNumber, formatScore, scoreColor } from '../../lib/activities';
import { fullName } from '../../lib/format';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import EmptyState from '../../components/ui/EmptyState';
import GradeModal from './GradeModal';

const FILTERS = [
  { id: 'all', label: 'Todos', test: () => true },
  { id: 'toGrade', label: 'Por calificar', test: (r) => r.attemptsUsed > 0 && !r.grade },
  { id: 'graded', label: 'Calificados', test: (r) => Boolean(r.grade) },
  { id: 'missing', label: 'Sin entregar', test: (r) => r.attemptsUsed === 0 },
];

// Pestaña "Entregas": cada inscrito con su última entrega y su nota
export default function SubmissionsRoster({ activity, roster }) {
  const [filter, setFilter] = useState('all');
  // Se guarda el id del estudiante (no el índice): la lista se refresca tras cada nota
  const [selectedId, setSelectedId] = useState(null);
  const { students, summary } = roster;
  const maxScore = Number(activity.maxScore);

  const rows = students.filter(FILTERS.find((f) => f.id === filter).test);
  const index = selectedId === null ? null : rows.findIndex((r) => r.student.id === selectedId);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Inscritos" value={summary.enrolled} />
        <StatCard label="Han entregado" value={summary.submitted} />
        <StatCard label="Por calificar" value={summary.toGrade} />
        <StatCard label="Media" value={summary.averageScore === null ? '—' : formatNumber(summary.averageScore)} hint={`sobre ${formatNumber(maxScore)}`} />
      </div>

      <Card
        padded={false}
        title="Estudiantes"
        action={
          <div className="flex flex-wrap gap-1" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${filter === f.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={Users} title={students.length ? 'Nadie en este filtro' : 'Aún no hay estudiantes inscritos'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Estudiante</th>
                  <th className="px-5 py-3 font-medium">Última entrega</th>
                  <th className="px-5 py-3 text-center font-medium">Intentos</th>
                  <th className="px-5 py-3 text-right font-medium">Nota</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const last = r.latestSubmission;
                  const st = last && SUBMISSION_STATUS[last.status];
                  const pct = r.grade && maxScore > 0 ? (r.grade.score / maxScore) * 100 : null;
                  return (
                    <tr key={r.student.id}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={r.student} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{fullName(r.student)}</p>
                            <p className="truncate text-xs text-slate-500">{r.student.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        {last ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="whitespace-nowrap text-slate-600">{formatDateTime(last.submittedAt)}</span>
                            {st && <Badge color={st.color}>{st.label}</Badge>}
                          </div>
                        ) : (
                          <span className="text-slate-400">Sin entregar</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-center text-slate-600">
                        {r.attemptsUsed}/{activity.maxAttempts}
                      </td>
                      <td className={`whitespace-nowrap px-5 py-3 text-right font-semibold ${scoreColor(pct)}`}>
                        {formatScore(r.grade?.score, maxScore)}
                        {r.grade?.isAutomatic && <span className="ml-1 text-xs font-normal text-slate-400">(auto)</span>}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button size="sm" variant={r.attemptsUsed > 0 && !r.grade ? 'primary' : 'secondary'} onClick={() => setSelectedId(r.student.id)}>
                          {r.grade ? 'Revisar' : 'Calificar'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <GradeModal
        activity={activity}
        rows={rows}
        index={index === -1 ? null : index}
        onIndexChange={(i) => setSelectedId(rows[i]?.student.id ?? null)}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}
