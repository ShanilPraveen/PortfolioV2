'use client';

import ContourBackground from '@/components/ContourBackground';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { FaFileAlt } from 'react-icons/fa';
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
    <div className="relative min-h-screen overflow-hidden py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(99,102,241,0.07) 0%, transparent 60%)' }}
      />
      <ContourBackground variant="publications" />
      <div className="container-content relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mb-14 space-y-4 text-center"
        >
          <div className="flex justify-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 shadow-lg shadow-indigo-500/25">
              <FaFileAlt size={22} className="text-white" aria-hidden="true" />
            </div>
          </div>
          <p className="text-indigo-400 text-sm font-semibold uppercase tracking-widest">Publications</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white">
            Explore My <span className="gradient-text">Research & Publications</span>
          </h1>
          <p className="text-slate-400 text-base max-w-xl mx-auto leading-relaxed">
            A collection of research papers I&apos;ve authored or co-authored - driven by curiosity, innovation, and a passion for solving real-world problems.
          </p>
        </motion.div>

        <div className="mx-auto w-full max-w-4xl lg:max-w-5xl">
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
              <div className="py-24 text-center text-slate-500">
                <FaFileAlt size={40} className="mx-auto mb-4 text-slate-600" aria-hidden="true" />
                <p className="text-lg">No publications yet.</p>
              </div>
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
