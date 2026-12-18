'use client';

import { useEffect, useState } from 'react';
import PublicationCard from '@/components/PublicationCard';
import { fetchPublications } from '@/lib/api';
import type { Publication } from '@/types';

type PublicationList =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; publications: Publication[] };

export default function PublicationsPage() {
  const [list, setList] = useState<PublicationList>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublications(controller.signal).then((publications) => {
      if (!controller.signal.aborted) setList({ status: 'ready', publications });
    }).catch(() => {
      if (!controller.signal.aborted) setList({ status: 'error' });
    });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="relative min-h-screen py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.13),transparent_70%)]"
      />
      <div className="container-content relative">
        <h1 className="font-display mb-10 text-center text-4xl font-bold tracking-tight sm:mb-14 sm:text-5xl">
          <span className="gradient-text">Publications</span>
        </h1>

        <div className="mx-auto w-full max-w-4xl">
          {list.status === 'loading' && (
            <p role="status" className="rounded-2xl border border-white/5 bg-[#0d1424] px-5 py-10 text-center text-slate-400">
              Loading publications…
            </p>
          )}
          {list.status === 'error' && (
            <div className="space-y-3 rounded-2xl border border-white/5 bg-[#0d1424] px-5 py-10 text-center">
              <p role="alert" className="text-slate-300">Couldn’t load publications.</p>
              <button
                type="button"
                className="min-h-11 rounded-lg px-3 text-sm font-semibold text-indigo-300 underline focus-visible:outline-2 focus-visible:outline-cyan-400"
                onClick={() => {
                  setList({ status: 'loading' });
                  setAttempt((value) => value + 1);
                }}
              >
                Try again
              </button>
            </div>
          )}
          {list.status === 'ready' && (
            list.publications.length === 0 ? (
              <p className="rounded-2xl border border-white/5 bg-[#0d1424] px-5 py-10 text-center text-slate-400">
                No publications yet.
              </p>
            ) : (
              <ul className="space-y-5 sm:space-y-6">
                {list.publications.map((publication) => (
                  <li key={publication._id}><PublicationCard publication={publication} /></li>
                ))}
              </ul>
            )
          )}
        </div>
      </div>
    </div>
  );
}
