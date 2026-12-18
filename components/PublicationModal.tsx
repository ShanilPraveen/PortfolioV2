'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FiX } from 'react-icons/fi';
import { addPublication } from '@/lib/api';
import type { Publication } from '@/types';

interface PublicationModalProps {
  onClose: () => void;
  onAdded: (publication: Publication) => void;
}

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400';
const labelClass = 'grid gap-1.5 text-sm font-medium text-slate-300';

export default function PublicationModal({ onClose, onAdded }: PublicationModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const data = new FormData(event.currentTarget);
    const authors = String(data.get('authors')).split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    setSaving(true);
    setError('');
    try {
      const publication = await addPublication({
        title: String(data.get('title')),
        authors,
        venue: String(data.get('venue')),
        link: String(data.get('link')),
        description: String(data.get('description')),
      });
      onAdded(publication);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to add publication.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="publication-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0d1424] p-5 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="publication-modal-title" className="text-xl font-semibold">Add Publication</h2>
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white disabled:opacity-50"
        >
          <FiX size={20} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" aria-busy={saving}>
        <label className={labelClass}>
          Paper title
          <input name="title" required maxLength={300} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Authors
          <span className="text-xs font-normal text-slate-400">Enter one name per line in publication order.</span>
          <textarea name="authors" required rows={3} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Conference / venue
          <input name="venue" required maxLength={300} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Paper link
          <input name="link" type="url" placeholder="https://" required maxLength={2048} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Description
          <textarea name="description" required rows={4} maxLength={5000} className={fieldClass} />
        </label>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={saving} className="shimmer-btn w-full rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? 'Saving…' : 'Add Publication'}
        </button>
      </form>
    </dialog>
  );
}
