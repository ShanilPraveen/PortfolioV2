import { FiArrowUpRight } from 'react-icons/fi';
import type { Publication } from '@/types';

export default function PublicationCard({ publication }: { publication: Publication }) {
  const headingId = `publication-${publication._id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d1424] p-5 transition-colors hover:border-indigo-400/30 focus-within:border-indigo-400/40 sm:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-indigo-500/70 via-cyan-400/30 to-transparent"
      />
      <h2 id={headingId} className="font-display text-xl font-semibold leading-snug text-white wrap-anywhere sm:text-2xl">
        {publication.title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300 wrap-anywhere sm:text-base">
        {publication.authors.join(', ')}
      </p>
      <p className="mt-3 max-w-full rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3 py-1.5 text-sm font-medium text-indigo-200 wrap-anywhere w-fit">
        {publication.venue}
      </p>
      <p className="mt-5 max-w-[70ch] text-sm leading-relaxed whitespace-pre-line text-slate-400 wrap-anywhere sm:text-base">
        {publication.description}
      </p>
      <div className="mt-5 border-t border-white/10 pt-3">
        <a
          href={publication.link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Read paper: ${publication.title} (opens in a new tab)`}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-indigo-400/20 bg-indigo-500/10 px-3.5 text-sm font-semibold text-indigo-200 transition-colors hover:border-cyan-400/40 hover:bg-indigo-500/20 hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          Read paper <FiArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
