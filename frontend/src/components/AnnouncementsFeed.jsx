import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Megaphone } from 'lucide-react';
import { announcementsApi } from '../api/announcements';
import { fullName, stripMarkdown, timeAgo } from '../lib/format';
import Card from './ui/Card';
import Spinner from './ui/Spinner';
import EmptyState from './ui/EmptyState';
import QueryError from './ui/QueryError';
import Avatar from './ui/Avatar';

// Últimos anuncios de todos los cursos del usuario
export default function AnnouncementsFeed({ limit = 5 }) {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['announcements', 'feed', limit],
    queryFn: () => announcementsApi.feed(limit),
  });

  return (
    <Card title="Anuncios recientes" padded={false}>
      {isPending && <Spinner />}
      {error && (
        <div className="p-5">
          <QueryError error={error} onRetry={refetch} />
        </div>
      )}
      {data?.length === 0 && (
        <EmptyState icon={Megaphone} title="Sin anuncios" description="Aquí verás los avisos de tus cursos." />
      )}
      {data?.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {data.map((a) => (
            <li key={a.id}>
              <Link to={`/courses/${a.course.slug}/announcements#announcement-${a.id}`} className="flex gap-3 px-5 py-4 hover:bg-slate-50">
              <Avatar user={a.author} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">
                  <span className="font-medium text-indigo-600">{a.course.title}</span> · {fullName(a.author)} ·{' '}
                  {timeAgo(a.createdAt)}
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">{a.title}</p>
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{stripMarkdown(a.content)}</p>
              </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
