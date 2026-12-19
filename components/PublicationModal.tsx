'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FaTimes } from 'react-icons/fa';
import { FiLoader } from 'react-icons/fi';
import { addPublication } from '@/lib/api';
import type { Publication } from '@/types';

interface PublicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublicationAdded: (publication: Publication) => void;
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-200 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition-all duration-200';
const labelClass = 'block text-slate-400 text-xs font-medium mb-1.5 uppercase tracking-wide';

export default function PublicationModal({ isOpen, onClose, onPublicationAdded }: PublicationModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement;
    titleRef.current?.focus();
    return () => {
      if (trigger instanceof HTMLElement) trigger.focus();
    };
  }, [isOpen]);

  function closeForm() {
    formRef.current?.reset();
    setError('');
    onClose();
  }

  function handleClose() {
    if (!loading) closeForm();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      handleClose();
    }

    if (event.key !== 'Tab') return;
    const controls = panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled)'
    );
    if (!controls?.length) return;

    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const data = new FormData(event.currentTarget);
    const authors = String(data.get('authors')).split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    setLoading(true);
    setError('');
    try {
      const publication = await addPublication({
        title: String(data.get('title')),
        authors,
        venue: String(data.get('venue')),
        link: String(data.get('link')),
        description: String(data.get('description')),
      });
      onPublicationAdded(publication);
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add publication.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="publication-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleClose}
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            ref={panelRef}
            key="publication-modal-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="publication-modal-title"
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={handleKeyDown}
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col bg-[#0d1424] border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between px-6 py-4 border-b border-white/10">
              <h2 id="publication-modal-title" className="text-white font-semibold text-lg">Add New Publication</h2>
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                aria-label="Close"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                <FaTimes size={16} aria-hidden="true" />
              </button>
            </div>

            <form ref={formRef} onSubmit={handleSubmit} className="min-h-0 px-6 py-5 space-y-4 overflow-y-auto" aria-busy={loading}>
              <div>
                <label htmlFor="publication-title" className={labelClass}>Paper title *</label>
                <input ref={titleRef} id="publication-title" name="title" required maxLength={300} className={inputClass} />
              </div>
              <div>
                <label htmlFor="publication-authors" className={labelClass}>Authors *</label>
                <p id="publication-authors-help" className="mb-1.5 text-xs text-slate-400">Enter one name per line in publication order.</p>
                <textarea id="publication-authors" name="authors" aria-describedby="publication-authors-help" required rows={3} className={inputClass} />
              </div>
              <div>
                <label htmlFor="publication-venue" className={labelClass}>Conference / venue *</label>
                <input id="publication-venue" name="venue" required maxLength={300} className={inputClass} />
              </div>
              <div>
                <label htmlFor="publication-link" className={labelClass}>Paper link *</label>
                <input id="publication-link" name="link" type="url" placeholder="https://" required maxLength={2048} className={inputClass} />
              </div>
              <div>
                <label htmlFor="publication-description" className={labelClass}>Description *</label>
                <textarea id="publication-description" name="description" required rows={4} maxLength={5000} className={inputClass} />
              </div>
              {error && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2"
                >
                  {error}
                </motion.p>
              )}
              <div className="flex gap-3 pt-1 pb-1">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 text-sm font-medium transition-all duration-200 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="shimmer-btn flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <FiLoader className="animate-spin" aria-hidden="true" /> Saving…
                    </span>
                  ) : 'Add Publication'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
