import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Muestra texto en Markdown. react-markdown NO interpreta HTML incrustado,
 * así que el contenido escrito por los docentes no puede inyectar scripts.
 */
export default function Markdown({ children, className = '' }) {
  return (
    <div className={`prose prose-slate max-w-none prose-headings:font-semibold prose-a:text-indigo-600 prose-code:font-normal [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-slate-100 [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 prose-code:before:content-none prose-code:after:content-none prose-pre:bg-slate-900 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {children || ''}
      </ReactMarkdown>
    </div>
  );
}
