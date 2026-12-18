import { Project, Blog, SiteSettings, Memory } from '@/types';
import type { Publication, PublicationInput } from '@/types';

// All API routes are in the same Next.js app — no need for a full URL
const API_BASE_URL = '/api';

export async function fetchPublications(signal?: AbortSignal): Promise<Publication[]> {
  const response = await fetch(`${API_BASE_URL}/publications`, { cache: 'no-store', signal });
  if (!response.ok) throw new Error('Failed to load publications.');
  return response.json();
}

async function writePublication(path: string, init: RequestInit, fallback: string) {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Sign in to manage publications.');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}/publications${path}`, { ...init, headers });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || fallback);
  }
  return response;
}

export async function addPublication(input: PublicationInput): Promise<Publication> {
  const response = await writePublication('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }, 'Failed to add publication.');
  return response.json();
}

export async function deletePublication(id: string): Promise<void> {
  await writePublication(`/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'Failed to delete publication.');
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export const loginAdmin = async (username: string, password: string): Promise<string> => {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Failed to login');
  }

  return data.token;
};

// ─── Projects ─────────────────────────────────────────────────────────────────

export const fetchProjects = async (): Promise<Project[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/projects`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch projects');
    return res.json();
  } catch (error) {
    console.error('Error fetching projects:', error);
    return [];
  }
};

export const addProject = async (formData: {
  title: string;
  description: string;
  githubUrl: string;
  techStack: string;
  image: File;
}): Promise<Project> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const data = new FormData();
  data.append('title', formData.title);
  data.append('description', formData.description);
  data.append('githubUrl', formData.githubUrl);
  data.append('techStack', formData.techStack);
  data.append('image', formData.image);

  const res = await fetch(`${API_BASE_URL}/projects`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: data,
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to add project');
  }

  return res.json();
};

export const deleteProject = async (id: string): Promise<void> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const res = await fetch(`${API_BASE_URL}/projects/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete project');
  }
};

// ─── Blogs ────────────────────────────────────────────────────────────────────

export const fetchBlogs = async (): Promise<Blog[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/blogs`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch blogs');
    return res.json();
  } catch (error) {
    console.error('Error fetching blogs:', error);
    return [];
  }
};

export const addBlog = async (formData: {
  title: string;
  description: string;
  image: File;
}): Promise<Blog> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const data = new FormData();
  data.append('title', formData.title);
  data.append('description', formData.description);
  data.append('image', formData.image);

  const res = await fetch(`${API_BASE_URL}/blogs`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: data,
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to add blog');
  }

  return res.json();
};

export const deleteBlog = async (id: string): Promise<void> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const res = await fetch(`${API_BASE_URL}/blogs/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete blog');
  }
};

// ─── Contact ──────────────────────────────────────────────────────────────────

export const sendEmail = async (data: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> => {
  const res = await fetch(`${API_BASE_URL}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.error || 'Failed to send email');
  }
};

// ─── Settings ─────────────────────────────────────────────────────────────────

export const getSettings = async (): Promise<SiteSettings> => {
  try {
    const res = await fetch(`${API_BASE_URL}/settings`);
    if (!res.ok) throw new Error('Failed to fetch settings');
    return res.json();
  } catch (error) {
    console.error('Error fetching settings:', error);
    return { blogsVisible: false };
  }
};

export const updateSettings = async (patch: Partial<SiteSettings>): Promise<SiteSettings> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const res = await fetch(`${API_BASE_URL}/settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to update settings');
  }

  return res.json();
};

// ─── Memories ─────────────────────────────────────────────────────────────────

export const fetchMemories = async (): Promise<Memory[]> => {
  try {
    const res = await fetch(`${API_BASE_URL}/memories`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('Failed to fetch memories');
    return res.json();
  } catch (error) {
    console.error('Error fetching memories:', error);
    return [];
  }
};

export const addMemory = async (formData: {
  image: File;
}): Promise<Memory> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const data = new FormData();
  data.append('image', formData.image);

  const res = await fetch(`${API_BASE_URL}/memories`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: data,
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to add memory');
  }

  return res.json();
};

export const deleteMemory = async (id: string): Promise<void> => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('No token found');

  const res = await fetch(`${API_BASE_URL}/memories/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete memory');
  }
};

