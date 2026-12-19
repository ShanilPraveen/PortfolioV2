'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import {
  FiPlusCircle,
  FiTrash2,
  FiFolder,
  FiBookOpen,
  FiFileText,
  FiImage,
  FiLogOut,
  FiEye,
  FiEyeOff,
  FiLoader,
} from 'react-icons/fi';
import { fetchProjects, fetchBlogs, fetchMemories, deleteProject, deleteBlog, deleteMemory } from '@/lib/api';
import { fetchPublications, deletePublication } from '@/lib/api';
import { Project, Blog, Memory } from '@/types';
import type { Publication } from '@/types';
import ProjectModal from '@/components/ProjectModal';
import BlogModal from '@/components/BlogModal';
import MemoryModal from '@/components/MemoryModal';
import PublicationModal from '@/components/PublicationModal';
import { useSettings } from '@/context/SiteSettingsContext';

type Tab = 'projects' | 'blogs' | 'memories' | 'publications';

export default function AdminPage() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const { blogsVisible, loading: settingsLoading, updateBlogsVisible } = useSettings();
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [publicationsLoading, setPublicationsLoading] = useState(true);
  const [publicationsError, setPublicationsError] = useState<string | null>(null);
  const publicationsRequest = useRef<AbortController | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('projects');
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [showPublicationModal, setShowPublicationModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ── Auth guard ──
  // Deferred via a resolved promise (rather than a direct sync setState call)
  // so state updates happen in a microtask, consistent with the async data-fetch
  // pattern used elsewhere in this app.
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.replace('/login');
      return;
    }
    Promise.resolve().then(() => {
      setIsAuthenticated(true);
      setAuthChecked(true);
    });
  }, [router]);

  const refreshProjects = () => fetchProjects().then(setProjects);
  const refreshBlogs = () => fetchBlogs().then(setBlogs);
  const refreshMemories = () => fetchMemories().then(setMemories);
  const refreshPublications = useCallback(() => {
    publicationsRequest.current?.abort();
    const request = new AbortController();
    publicationsRequest.current = request;
    return fetchPublications(request.signal).then((items) => {
      if (request.signal.aborted) return;
      setPublications(items);
      setPublicationsError(null);
    }).catch((err) => {
      if (!request.signal.aborted) {
        setPublicationsError(err instanceof Error ? err.message : 'Failed to load publications.');
      }
    }).finally(() => {
      if (!request.signal.aborted) setPublicationsLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    refreshProjects();
    refreshBlogs();
    refreshMemories();
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void refreshPublications();
    return () => publicationsRequest.current?.abort();
  }, [isAuthenticated, refreshPublications]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  const handleDeleteProject = async (id: string) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await deleteProject(id);
      setProjects((prev) => prev.filter((p) => p._id !== id));
      await refreshProjects();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete project.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setDeletingId(null);
    }
  };

  const handleProjectAdded = (newProject?: Project) => {
    setActionError(null);
    if (newProject) {
      setProjects((prev) => [newProject, ...prev]);
    }
    refreshProjects();
  };

  const handleDeleteBlog = async (id: string) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await deleteBlog(id);
      setBlogs((prev) => prev.filter((b) => b._id !== id));
      await refreshBlogs();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete blog.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setDeletingId(null);
    }
  };

  const handleBlogAdded = (newBlog?: Blog) => {
    setActionError(null);
    if (newBlog) {
      setBlogs((prev) => [newBlog, ...prev]);
    }
    refreshBlogs();
  };

  const handleDeleteMemory = async (id: string) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m._id !== id));
      await refreshMemories();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete memory.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setDeletingId(null);
    }
  };

  const handleMemoryAdded = (newMemory?: Memory) => {
    setActionError(null);
    if (newMemory) {
      setMemories((prev) => [...prev, newMemory]);
    }
    refreshMemories();
  };

  const handleDeletePublication = async (id: string) => {
    setDeletingId(id);
    setActionError(null);
    try {
      await deletePublication(id);
      setPublications((prev) => prev.filter((publication) => publication._id !== id));
      await refreshPublications();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete publication.';
      setActionError(msg);
      setTimeout(() => setActionError(null), 5000);
    } finally {
      setDeletingId(null);
    }
  };

  const handlePublicationAdded = (newPublication: Publication) => {
    setActionError(null);
    setPublications((prev) => [newPublication, ...prev]);
    void refreshPublications();
  };

  const handleToggleBlogs = async () => {
    if (settingsLoading || isUpdatingSettings) return;
    setIsUpdatingSettings(true);
    setSettingsError(null);
    try {
      await updateBlogsVisible(!blogsVisible);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Failed to update setting. Please try again.');
      setTimeout(() => setSettingsError(null), 5000);
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  // ── Loading / guard states ──
  if (!authChecked) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-slate-500 text-sm">Checking authentication…</p>
      </div>
    );
  }

  if (!isAuthenticated) return null; // redirecting

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
  };
  const itemVariants = {
    hidden: { y: 16, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  };

  return (
    <div className="relative py-16 min-h-screen overflow-hidden">
      {/* Background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(99,102,241,0.07) 0%, transparent 60%)' }}
      />

      <div className="container-content relative z-10">
        {/* ── Header ── */}
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10"
        >
          <div>
            <p className="text-indigo-400 text-xs font-semibold uppercase tracking-widest mb-1">Dashboard</p>
            <h1
              className="font-extrabold text-white"
              style={{ fontSize: 'var(--text-h1)' }}
            >
              Welcome, <span className="gradient-text">Shanil</span>!
            </h1>
            <p className="text-slate-400 text-sm mt-1">Manage your projects and blogs</p>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 text-sm font-medium transition-colors self-start"
          >
            <FiLogOut size={15} /> Logout
          </button>
        </motion.div>

        {/* ── Action buttons ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="flex flex-col sm:flex-row sm:flex-wrap gap-4 mb-10"
        >
          <button
            onClick={() => setShowProjectModal(true)}
            className="shimmer-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl
                       bg-gradient-to-r from-indigo-500 to-cyan-500 text-white font-semibold text-sm
                       shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-shadow duration-300"
          >
            <FiPlusCircle size={16} /> Add Project
          </button>
          <button
            onClick={() => setShowBlogModal(true)}
            className="shimmer-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl
                       bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-semibold text-sm
                       shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-shadow duration-300"
          >
            <FiPlusCircle size={16} /> Add Blog
          </button>
          <button
            onClick={() => setShowMemoryModal(true)}
            className="shimmer-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl
                       bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold text-sm
                       shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40 transition-shadow duration-300"
          >
            <FiPlusCircle size={16} /> Upload Memory
          </button>
          <button
            type="button"
            onClick={() => setShowPublicationModal(true)}
            className="shimmer-btn flex-1 sm:flex-none inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl
                       bg-gradient-to-r from-indigo-500 to-cyan-500 text-white font-semibold text-sm
                       shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-shadow duration-300"
          >
            <FiPlusCircle size={16} aria-hidden="true" /> Add Publication
          </button>
        </motion.div>

        {/* ── Site Settings ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="rounded-2xl border border-white/5 bg-[#0d1424] p-5 sm:p-6 mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div
                className={`p-2.5 rounded-xl border transition-colors ${
                  blogsVisible
                    ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                    : 'bg-white/5 border-white/5 text-slate-400'
                }`}
              >
                {blogsVisible ? <FiEye size={20} /> : <FiEyeOff size={20} />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-white font-semibold text-sm sm:text-base">
                    Blogs Page Visibility
                  </h3>
                  {settingsLoading ? (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/5 text-slate-400">
                      Loading…
                    </span>
                  ) : (
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                        blogsVisible
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                      }`}
                    >
                      {blogsVisible ? 'Visible to visitors' : 'Hidden from visitors'}
                    </span>
                  )}
                </div>
                <p className="text-slate-400 text-xs mt-0.5">
                  {blogsVisible
                    ? 'The Blogs page and navigation links are currently public and visible to visitors.'
                    : 'The Blogs page is hidden and navigation links are omitted across the site.'}
                </p>
              </div>
            </div>

            {/* Toggle Switch */}
            <div className="flex items-center gap-3 self-end sm:self-center">
              {isUpdatingSettings && (
                <FiLoader className="animate-spin text-indigo-400" size={16} />
              )}
              <button
                type="button"
                role="switch"
                aria-checked={blogsVisible}
                aria-label="Toggle blogs page visibility"
                disabled={settingsLoading || isUpdatingSettings}
                onClick={handleToggleBlogs}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                  blogsVisible ? 'bg-indigo-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    blogsVisible ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {settingsError && (
            <p className="text-xs text-rose-400 mt-3 pt-3 border-t border-white/5">
              {settingsError}
            </p>
          )}
        </motion.div>

        {/* ── Tabs ── */}
        <div className="rounded-2xl border border-white/5 bg-[#0d1424] overflow-hidden">
          <div className="flex overflow-x-auto border-b border-white/5">
            <button
              onClick={() => setActiveTab('projects')}
              className={`flex-1 py-4 px-3 sm:px-6 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-200 ${
                activeTab === 'projects'
                  ? 'text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/5'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <FiFolder size={15} /> Projects ({projects.length})
            </button>
            <button
              onClick={() => setActiveTab('blogs')}
              className={`flex-1 py-4 px-3 sm:px-6 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-200 ${
                activeTab === 'blogs'
                  ? 'text-cyan-400 border-b-2 border-cyan-500 bg-cyan-500/5'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <FiBookOpen size={15} /> Blogs ({blogs.length})
            </button>
            <button
              onClick={() => setActiveTab('memories')}
              className={`flex-1 py-4 px-3 sm:px-6 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-200 ${
                activeTab === 'memories'
                  ? 'text-purple-400 border-b-2 border-purple-500 bg-purple-500/5'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <FiImage size={15} /> Memories ({memories.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('publications')}
              className={`flex-1 shrink-0 py-4 px-3 sm:px-6 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-200 ${
                activeTab === 'publications'
                  ? 'text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/5'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <FiFileText size={15} aria-hidden="true" />
              Publications ({publications.length})
            </button>
          </div>

          <div className="p-6">
            {actionError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-6 bg-red-500/10 border border-red-500/25 text-red-300 px-4 py-3 rounded-xl text-sm"
              >
                {actionError}
              </motion.div>
            )}
            <AnimatePresence mode="wait">
              {activeTab === 'projects' && (
                <motion.div
                  key="projects-tab"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
                >
                  {projects.length === 0 ? (
                    <p className="text-slate-500 col-span-full text-center py-16">
                      No projects found. Add your first project!
                    </p>
                  ) : (
                    projects.map((project) => (
                      <motion.div
                        key={project._id}
                        variants={itemVariants}
                        className="rounded-xl border border-white/5 bg-white/[0.02] overflow-hidden hover:border-indigo-500/25 transition-colors duration-300"
                      >
                        {project.imageUrl && (
                          <div className="relative w-full h-36">
                            <Image src={project.imageUrl} alt={project.title} fill className="object-cover" sizes="300px" />
                          </div>
                        )}
                        <div className="p-4">
                          <h3 className="text-white font-semibold text-base truncate">{project.title}</h3>
                          <p className="text-slate-400 text-sm mt-1.5 line-clamp-2">{project.description}</p>
                          <div className="flex justify-end mt-3">
                            <button
                              onClick={() => handleDeleteProject(project._id)}
                              disabled={deletingId === project._id}
                              className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors duration-200 disabled:opacity-40"
                              aria-label="Delete project"
                            >
                              <FiTrash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </motion.div>
              )}

              {activeTab === 'blogs' && (
                <motion.div
                  key="blogs-tab"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
                >
                  {blogs.length === 0 ? (
                    <p className="text-slate-500 col-span-full text-center py-16">
                      No blogs found. Add your first blog post!
                    </p>
                  ) : (
                    blogs.map((blog) => (
                      <motion.div
                        key={blog._id}
                        variants={itemVariants}
                        className="rounded-xl border border-white/5 bg-white/[0.02] overflow-hidden hover:border-cyan-500/25 transition-colors duration-300"
                      >
                        {blog.imageUrl && (
                          <div className="relative w-full h-36">
                            <Image src={blog.imageUrl} alt={blog.title} fill className="object-cover" sizes="300px" />
                          </div>
                        )}
                        <div className="p-4">
                          <h3 className="text-white font-semibold text-base truncate">{blog.title}</h3>
                          <p className="text-slate-400 text-sm mt-1.5 line-clamp-2">{blog.description}</p>
                          <div className="flex justify-end mt-3">
                            <button
                              onClick={() => handleDeleteBlog(blog._id)}
                              disabled={deletingId === blog._id}
                              className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors duration-200 disabled:opacity-40"
                              aria-label="Delete blog"
                            >
                              <FiTrash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </motion.div>
              )}
              {activeTab === 'memories' && (
                <motion.div
                  key="memories-tab"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4"
                >
                  {memories.length === 0 ? (
                    <p className="text-slate-500 col-span-full text-center py-16">
                      No memories found. Upload your first photo snapshot!
                    </p>
                  ) : (
                    memories.map((memory) => (
                      <motion.div
                        key={memory._id}
                        variants={itemVariants}
                        className="relative aspect-square rounded-xl overflow-hidden border border-white/5 bg-white/[0.02] group"
                      >
                        <Image
                          src={memory.imageUrl}
                          alt="Memory snapshot"
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-end p-2.5">
                          <button
                            onClick={() => handleDeleteMemory(memory._id)}
                            disabled={deletingId === memory._id}
                            className="p-2 text-red-400 hover:text-red-300 bg-black/60 hover:bg-red-500/20 backdrop-blur-md rounded-lg transition-colors duration-200 disabled:opacity-40"
                            aria-label="Delete memory"
                          >
                            {deletingId === memory._id ? (
                              <FiLoader className="animate-spin text-red-400" size={15} />
                            ) : (
                              <FiTrash2 size={15} />
                            )}
                          </button>
                        </div>
                      </motion.div>
                    ))
                  )}
                </motion.div>
              )}
              {activeTab === 'publications' && (
                <motion.div
                  key="publications-tab"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
                >
                  {publicationsLoading && (
                    <p role="status" className="text-slate-500 col-span-full text-center py-16">Loading publications…</p>
                  )}
                  {publicationsError && (
                    <div className="col-span-full text-center py-6">
                      <p role="alert" className="text-red-300 text-sm">{publicationsError}</p>
                      <button type="button" onClick={() => void refreshPublications()} className="mt-2 text-indigo-300 text-sm underline">
                        Try again
                      </button>
                    </div>
                  )}
                  {!publicationsLoading && !publicationsError && publications.length === 0 && (
                    <p className="text-slate-500 col-span-full text-center py-16">
                      No publications found. Add your first publication!
                    </p>
                  )}
                  {publications.map((publication) => (
                    <motion.div
                      key={publication._id}
                      variants={itemVariants}
                      className="rounded-xl border border-white/5 bg-white/[0.02] overflow-hidden hover:border-indigo-500/25 transition-colors duration-300"
                    >
                      <div className="p-4 wrap-anywhere">
                        <h3 className="text-white font-semibold text-base">{publication.title}</h3>
                        <p className="text-slate-400 text-sm mt-1.5 line-clamp-2">{publication.authors.join(', ')}</p>
                        <p className="text-indigo-300 text-sm mt-1.5 line-clamp-2">{publication.venue}</p>
                        <div className="flex justify-end mt-3">
                          <button
                            type="button"
                            onClick={() => handleDeletePublication(publication._id)}
                            disabled={deletingId === publication._id}
                            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors duration-200 disabled:opacity-40"
                            aria-label={`Delete ${publication.title}`}
                          >
                            <FiTrash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      <ProjectModal
        isOpen={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        onProjectAdded={handleProjectAdded}
      />
      <BlogModal
        isOpen={showBlogModal}
        onClose={() => setShowBlogModal(false)}
        onBlogAdded={handleBlogAdded}
      />
      <MemoryModal
        isOpen={showMemoryModal}
        onClose={() => setShowMemoryModal(false)}
        onMemoryAdded={handleMemoryAdded}
      />
      <PublicationModal
        isOpen={showPublicationModal}
        onClose={() => setShowPublicationModal(false)}
        onPublicationAdded={handlePublicationAdded}
      />
    </div>
  );
}
