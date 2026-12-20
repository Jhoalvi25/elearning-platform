import { useState } from 'react';
import { Send } from 'lucide-react';
import MarkdownEditor from './MarkdownEditor';
import Button from '../ui/Button';
import Alert from '../ui/Alert';

/**
 * Formulario de texto reutilizable (responder / editar).
 * onSubmit(content) devuelve una promesa; si falla se muestra el error.
 */
export default function ReplyForm({ initialValue = '', submitLabel = 'Responder', placeholder, onSubmit, onCancel, autoFocus, rows = 4 }) {
  const [content, setContent] = useState(initialValue);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return setError('Escribe un mensaje');
    setError('');
    setSaving(true);
    try {
      await onSubmit(content.trim());
      setContent('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && <Alert type="error">{error}</Alert>}
      <MarkdownEditor value={content} onChange={setContent} rows={rows} placeholder={placeholder} autoFocus={autoFocus} />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" size="sm" icon={Send} loading={saving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
