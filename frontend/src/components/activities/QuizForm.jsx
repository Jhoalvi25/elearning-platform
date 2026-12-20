import { useState } from 'react';
import { Send } from 'lucide-react';
import { formatNumber } from '../../lib/activities';
import Button from '../ui/Button';

const optionClass = (checked) =>
  `flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm ring-1 transition ${
    checked ? 'bg-indigo-50 text-indigo-900 ring-indigo-300' : 'text-slate-700 ring-slate-200 hover:bg-slate-50'
  }`;

function QuestionInput({ question: q, value, onChange }) {
  const name = `q-${q.id}`;
  if (q.type === 'multiple_choice') {
    return (
      <div className="space-y-2" role="radiogroup">
        {q.options.map((opt, i) => (
          <label key={i} className={optionClass(value === i)}>
            <input type="radio" name={name} checked={value === i} onChange={() => onChange(i)} className="accent-indigo-600" />
            {opt}
          </label>
        ))}
      </div>
    );
  }
  if (q.type === 'true_false') {
    return (
      <div className="flex gap-2" role="radiogroup">
        {[
          [true, 'Verdadero'],
          [false, 'Falso'],
        ].map(([v, label]) => (
          <label key={label} className={`${optionClass(value === v)} flex-1`}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} className="accent-indigo-600" />
            {label}
          </label>
        ))}
      </div>
    );
  }
  const common =
    'block w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600';
  return q.type === 'essay' ? (
    <textarea rows={5} aria-label="Tu respuesta" className={common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="Escribe tu respuesta…" />
  ) : (
    <input aria-label="Tu respuesta" className={common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="Tu respuesta" />
  );
}

/**
 * Formulario de un cuestionario/examen. onSubmit(answers, unanswered) devuelve una promesa.
 * answers: { "<idPregunta>": respuesta } solo con las respondidas.
 */
export default function QuizForm({ questions, submitting, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const isAnswered = (v) => v !== undefined && v !== null && String(v).trim() !== '';
  const answeredCount = questions.filter((q) => isAnswered(answers[q.id])).length;

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(
      Object.entries(answers)
        .filter(([, v]) => isAnswered(v))
        .map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
    );
    onSubmit(payload, questions.length - answeredCount);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ol className="space-y-4">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="mb-3 flex items-start justify-between gap-4">
              <p className="whitespace-pre-wrap text-sm font-medium text-slate-900">
                <span className="mr-1 text-slate-400">{i + 1}.</span> {q.statement}
              </p>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{formatNumber(q.points)} pt</span>
            </div>
            <QuestionInput question={q} value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />
          </li>
        ))}
      </ol>
      <div className="sticky bottom-0 flex items-center justify-between gap-4 rounded-xl bg-white/95 p-4 shadow-sm ring-1 ring-slate-200 backdrop-blur">
        <span className="text-sm text-slate-600">
          {answeredCount} de {questions.length} respondidas
        </span>
        <Button type="submit" icon={Send} loading={submitting}>
          Enviar respuestas
        </Button>
      </div>
    </form>
  );
}
