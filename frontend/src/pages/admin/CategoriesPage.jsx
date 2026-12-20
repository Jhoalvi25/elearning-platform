import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { categoriesApi } from '../../api/courses';
import useConfirm from '../../hooks/useConfirm';
import useForm from '../../hooks/useForm';
import PageHeader from '../../components/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input, { Textarea } from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

function CategoryModal({ open, onClose, category, onSaved }) {
  const { field, handleSubmit, formError, submitting } = useForm({
    name: category?.name ?? '',
    description: category?.description ?? '',
  });

  const onSubmit = handleSubmit(
    async (v) => {
      const payload = { name: v.name.trim(), description: v.description.trim() || null };
      if (category) await categoriesApi.update(category.id, payload);
      else await categoriesApi.create(payload);
      toast.success(category ? 'Categoría actualizada' : 'Categoría creada');
      await onSaved();
      onClose();
    },
    (v) => (v.name.trim().length < 2 ? { name: 'Mínimo 2 caracteres' } : {})
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="category-form" loading={submitting}>
            {category ? 'Guardar' : 'Crear categoría'}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Nombre" placeholder="Ej. Programación" {...field('name')} />
        <Textarea label="Descripción (opcional)" rows={3} {...field('description')} />
      </form>
    </Modal>
  );
}

// /admin/categories
export default function CategoriesPage() {
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [modal, setModal] = useState(null);
  const { data: categories, isPending, error, refetch } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });

  // Las categorías aparecen en el catálogo y en las fichas de curso
  const invalidate = () =>
    Promise.all(['categories', 'courses', 'course'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

  const remove = useMutation({
    mutationFn: (id) => categoriesApi.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Categoría eliminada');
    },
    onError: (err) => toast.error(err.message),
  });

  const onDelete = async (c) => {
    const ok = await confirm({
      title: `¿Eliminar "${c.name}"?`,
      description: c.coursesTotal
        ? `${c.coursesTotal} curso(s) quedarán sin categoría (no se borran).`
        : 'Ningún curso usa esta categoría.',
      confirmText: 'Eliminar',
      danger: true,
    });
    if (ok) remove.mutate(c.id);
  };

  return (
    <>
      <PageHeader
        title="Categorías"
        description="Organizan el catálogo de cursos."
        actions={
          <Button icon={Plus} onClick={() => setModal({})}>
            Nueva categoría
          </Button>
        }
      />
      {isPending ? (
        <Spinner className="py-16" />
      ) : error ? (
        <QueryError error={error} onRetry={refetch} />
      ) : categories.length === 0 ? (
        <Card>
          <EmptyState icon={Tags} title="Sin categorías" description="Crea la primera para organizar el catálogo." />
        </Card>
      ) : (
        <Card padded={false}>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Categoría</th>
                <th className="px-5 py-3 text-right font-medium">Publicados</th>
                <th className="px-5 py-3 text-right font-medium">Total cursos</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{c.name}</p>
                    {c.description && <p className="line-clamp-2 text-xs text-slate-500">{c.description}</p>}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {c.coursesCount > 0 ? (
                      <Link to={`/catalog?categoryId=${c.id}`} className="font-medium text-indigo-600 hover:text-indigo-700">
                        {c.coursesCount}
                      </Link>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right text-slate-600">{c.coursesTotal}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end">
                      <button type="button" title={`Editar ${c.name}`} onClick={() => setModal({ category: c })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                        <Pencil className="size-4" />
                        <span className="sr-only">Editar {c.name}</span>
                      </button>
                      <button
                        type="button"
                        title={`Eliminar ${c.name}`}
                        onClick={() => onDelete(c)}
                        disabled={remove.isPending}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 className="size-4" />
                        <span className="sr-only">Eliminar {c.name}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <CategoryModal
        key={modal?.category?.id ?? (modal ? 'new' : 'closed')}
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        category={modal?.category}
        onSaved={invalidate}
      />
    </>
  );
}
