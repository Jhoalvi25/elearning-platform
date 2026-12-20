import { ExternalLink } from 'lucide-react';

// Convierte enlaces de YouTube/Vimeo en su versión "embed"
const toEmbed = (url) => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtube.com' && u.searchParams.get('v')) return `https://www.youtube-nocookie.com/embed/${u.searchParams.get('v')}`;
    if (host === 'youtube.com' && u.pathname.startsWith('/embed/')) return url;
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed${u.pathname}`;
    if (host === 'vimeo.com' && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
  } catch {
    return null;
  }
  return null;
};

export default function VideoEmbed({ url, title }) {
  if (!url) return null;
  const embed = toEmbed(url);

  if (embed) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-black shadow-sm">
        <iframe
          src={embed}
          title={title}
          className="size-full"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
    return <video src={url} controls className="aspect-video w-full rounded-xl bg-black" />;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-4 text-sm font-medium text-white hover:bg-slate-800"
    >
      <ExternalLink className="size-4" /> Ver el video en una pestaña nueva
    </a>
  );
}
