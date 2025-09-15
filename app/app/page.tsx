'use client';
import { useEffect, useMemo, useState } from 'react';

type Note = { id: string; title: string; content?: string; createdAt: string; updatedAt: string };

type TokenPayload = {
  sub: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
  tenantId: string;
  tenantSlug: string;
  exp: number;
};

function parseJwt(token: string): TokenPayload | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export default function AppPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const token = useMemo(() => (mounted ? localStorage.getItem('token') : null), [mounted]);
  const payload = useMemo(() => (token ? parseJwt(token) : null), [token]);

  async function fetchNotes() {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/notes', { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) {
        location.href = '/';
        return;
      }
      const data = await res.json();
      setNotes(data.notes || []);
    } catch (e: any) {
      setError(e.message || 'Failed to fetch notes');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!token) {
      location.href = '/';
    } else {
      fetchNotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, token]);

  async function createNote(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError('');
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title, content })
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.limitReached && payload?.role === 'ADMIN') {
        setError(`Note limit reached. Please upgrade to Pro.`);
      } else {
        setError(data.error || 'Failed to create note');
      }
      return;
    }
    setTitle('');
    setContent('');
    fetchNotes();
  }

  async function deleteNote(id: string) {
    if (!token) return;
    await fetch(`/api/notes/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchNotes();
  }

  async function upgrade() {
    if (!token || !payload) return;
    const res = await fetch(`/api/tenants/${payload.tenantSlug}/upgrade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      setError('');
      fetchNotes();
    } else {
      const data = await res.json();
      setError(data.error || 'Upgrade failed');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Your Notes</h1>
        <div style={{ fontSize: 14, color: '#555' }}>
          {mounted && payload ? (
            <>
              <span>{payload.email}</span> · {payload.tenantSlug} · {payload.role}
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  location.href = '/';
                }}
                style={{ marginLeft: 12, padding: '0.3rem 0.6rem', border: '1px solid #ddd', borderRadius: 6 }}
              >
                Logout
              </button>
            </>
          ) : null}
        </div>
      </div>

      {error && (
        <div
          style={{
            background: '#FEF3C7',
            border: '1px solid #F59E0B',
            color: '#92400E',
            padding: '0.75rem',
            borderRadius: 8,
            marginBottom: '1rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>{error}</div>
            {mounted && payload?.role === 'ADMIN' && (
              <button onClick={upgrade} style={{ marginLeft: 12, padding: '0.4rem 0.7rem', background: '#111827', color: 'white', borderRadius: 6 }}>
                Upgrade to Pro
              </button>
            )}
          </div>
        </div>
      )}

      <form onSubmit={createNote} style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
        <input
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{ padding: '0.6rem 0.75rem', border: '1px solid #ccc', borderRadius: 6 }}
        />
        <textarea
          placeholder="Content (optional)"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
          style={{ padding: '0.6rem 0.75rem', border: '1px solid #ccc', borderRadius: 6 }}
        />
        <button style={{ padding: '0.6rem 0.75rem', background: '#111827', color: 'white', borderRadius: 6, border: 0 }}>Add Note</button>
      </form>

      {loading ? (
        <div>Loading...</div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
          {notes.map((n) => (
            <li key={n.id} style={{ border: '1px solid #eee', borderRadius: 8, padding: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{n.title}</div>
                  {n.content && <div style={{ color: '#555' }}>{n.content}</div>}
                </div>
                <button onClick={() => deleteNote(n.id)} style={{ padding: '0.3rem 0.6rem', border: '1px solid #ddd', borderRadius: 6 }}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
