'use client';

import { useEffect, useState } from 'react';
import { FiLoader, FiPlusCircle, FiTrash2 } from 'react-icons/fi';
import PublicationModal from '@/components/PublicationModal';
import { deletePublication, fetchPublications } from '@/lib/api';
import type { Publication } from '@/types';

interface AdminPublicationsProps {
  onCountChange: (count: number) => void;
}

export default function AdminPublications({ onCountChange }: AdminPublicationsProps) {
  const [publications, setPublications] = useState<Publication[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublications(controller.signal).then((items) => {
      if (controller.signal.aborted) return;
      setPublications(items);
      onCountChange(items.length);
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : 'Failed to load publications.');
      }
    });
    return () => controller.abort();
  }, [loadAttempt, onCountChange]);

  function updateList(items: Publication[]) {
    setPublications(items);
    onCountChange(items.length);
  }

  async function handleDelete(publication: Publication) {
    if (!publications || deletingId || !window.confirm(`Delete “${publication.title}”?`)) return;

    setDeletingId(publication._id);
    setActionError('');
    try {
      await deletePublication(publication._id);
      updateList(publications.filter((item) => item._id !== publication._id));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to delete publication.');
    } finally {
      setDeletingId(null);
    }
  }

  if (loadError) {
    return (
      <div className="space-y-3 py-6 text-center">
        <p role="alert" className="text-sm text-red-300">{loadError}</p>
        <button type="button" className="text-sm font-semibold text-indigo-300 underline" onClick={() => {
          setLoadError('');
          setLoadAttempt((attempt) => attempt + 1);
        }}>
          Try again
        </button>
      </div>
    );
  }

  if (!publications) {
    return <p role="status" className="py-10 text-center text-sm text-slate-400">Loading publications…</p>;
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => setShowModal(true)}
        disabled={!!deletingId}
        className="shimmer-btn inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        <FiPlusCircle size={16} aria-hidden="true" /> Add Publication
      </button>
      {actionError && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{actionError}</p>}

      {publications.length === 0 ? (
        <p className="py-10 text-center text-slate-400">No publications yet.</p>
      ) : (
        <ul className="space-y-3">
          {publications.map((publication) => (
            <li key={publication._id} className="flex items-start justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 sm:p-4">
              <div className="min-w-0 wrap-anywhere">
                <h2 className="font-semibold text-white">{publication.title}</h2>
                <p className="mt-1 text-sm text-slate-400">{publication.authors.join(', ')}</p>
                <p className="mt-1 text-sm text-indigo-300">{publication.venue}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(publication)}
                disabled={!!deletingId}
                aria-label={`Delete ${publication.title}`}
                className="grid size-11 shrink-0 place-items-center rounded-lg text-red-300 hover:bg-red-500/10 disabled:opacity-50"
              >
                {deletingId === publication._id ? (
                  <FiLoader className="animate-spin" aria-hidden="true" />
                ) : (
                  <FiTrash2 aria-hidden="true" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {showModal && (
        <PublicationModal
          onClose={() => setShowModal(false)}
          onAdded={(publication) => {
            setActionError('');
            updateList([publication, ...publications]);
          }}
        />
      )}
    </div>
  );
}
