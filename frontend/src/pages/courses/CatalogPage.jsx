import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Search, SearchX } from 'lucide-react';
import { categoriesApi, coursesApi } from '../../api/courses';
import useDebounce from '../../hooks/useDebounce';
import PageHeader from '../../components/PageHeader';
import CourseCard from '../../components/CourseCard';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';
import Pagination from '../../components/ui/Pagination';

const SORTS = [
  { value: 'newest', label: 'Más recientes' },
  { value: 'title', label: 'Título (A-Z)' },
  { value: 'oldest', label: 'Más antiguos' },
];

export default function CatalogPage() {
  const [search, setSearch] = useState('');
  // ?categoryId=… permite enlazar el catálogo ya filtrado (p. ej. desde Categorías)
  const [searchParams] = useSearchParams();
  const [categoryId, setCategoryId] = useState(() => searchParams.get('categoryId') ?? '');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search.trim());

  const categories = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list, staleTime: 5 * 60_000 });

  const params = { search: debouncedSearch || undefined, categoryId: categoryId || undefined, sort, page, limit: 12 };
  const { data, isPending, isFetching, error, refetch } = useQuery({
    queryKey: ['courses', 'catalog', params],
    queryFn: () => coursesApi.list(params),
    placeholderData: keepPreviousData, // mantiene los resultados anteriores mientras carga la nueva página
  });

  // Cualquier cambio de filtro vuelve a la página 1
  const withReset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Catálogo de cursos" description="Encuentra tu próximo curso e inscríbete." />

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_200px_180px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            placeholder="Buscar por título o descripción…"
            aria-label="Buscar cursos"
            className="pl-9"
            value={search}
            onChange={withReset(setSearch)}
          />
        </div>
        <Select
          aria-label="Categoría"
          placeholder="Todas las categorías"
          value={categoryId}
          onChange={withReset(setCategoryId)}
          options={(categories.data ?? []).map((c) => ({ value: c.id, label: `${c.name} (${c.coursesCount})` }))}
        />
        <Select aria-label="Ordenar" value={sort} onChange={withReset(setSort)} options={SORTS} />
      </div>

      {isPending && <Spinner />}
      {error && <QueryError error={error} onRetry={refetch} />}
      {data?.data.length === 0 && (
        <EmptyState
          icon={SearchX}
          title="No hay cursos que coincidan"
          description="Prueba con otra búsqueda o quita los filtros."
        />
      )}
      {data?.data.length > 0 && (
        <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}>
          {data.data.map((course) => (
            <CourseCard key={course.id} course={course} to={`/courses/${course.slug}`} showStudents />
          ))}
        </div>
      )}
      <Pagination meta={data?.meta} onPageChange={setPage} />
    </>
  );
}
