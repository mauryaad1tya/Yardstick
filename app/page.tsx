'use client';
import { useState } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('token', data.token);
      location.href = '/app';
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem' }}>SaaS Notes</h1>
      <p style={{ color: '#555', marginBottom: '1rem' }}>Login with one of the predefined accounts:</p>
      <ul style={{ marginBottom: '1rem', lineHeight: 1.6 }}>
        <li>admin@acme.test / password</li>
        <li>user@acme.test / password</li>
        <li>admin@globex.test / password</li>
        <li>user@globex.test / password</li>
      </ul>
      <form onSubmit={onSubmit} style={{ display: 'grid', gap: '0.75rem', maxWidth: 420 }}>
        <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} type="email" required style={{ padding: '0.6rem 0.75rem', border: '1px solid #ccc', borderRadius: 6 }} />
        <input placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} type="password" required style={{ padding: '0.6rem 0.75rem', border: '1px solid #ccc', borderRadius: 6 }} />
        <button disabled={loading} style={{ padding: '0.6rem 0.75rem', background: '#111827', color: 'white', borderRadius: 6, border: 0 }}>{loading ? 'Logging in...' : 'Login'}</button>
        {error && <div style={{ color: 'crimson' }}>{error}</div>}
      </form>
    </div>
  );
}
