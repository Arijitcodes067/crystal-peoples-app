'use client';

import { useState } from 'react';
import { api } from '@/lib/client';

const DEMO = [
  { username: 'priya', label: 'Priya Sharma', role: 'Manager' },
  { username: 'rohan', label: 'Rohan Verma', role: 'Employee' },
  { username: 'diya', label: 'Diya Kapoor', role: 'Employee' },
  { username: 'meera', label: 'Meera Joshi', role: 'Employee' },
];

export default function LoginForm({ showDemoAccounts }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function login(u = username, p = password) {
    setBusy(true);
    setError('');
    try {
      const { role } = await api('/api/login', { method: 'POST', body: { username: u, password: p } });
      window.location.href = role === 'manager' ? '/manager' : '/employee';
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="login-wrap">
      <div className="login-card card">
        <div className="brand brand-lg">
          <span className="brand-mark">◆</span> Crystal People
        </div>
        <p className="muted">Monthly performance check-ins</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            login();
          }}
        >
          <label className="field">
            <span>Username</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" placeholder="e.g. priya" />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {showDemoAccounts && <div className="demo">
          <p className="demo-title">Demo accounts (password: <code>crystal123</code>)</p>
          <div className="demo-list">
            {DEMO.map((d) => (
              <button key={d.username} className="demo-user" disabled={busy} onClick={() => login(d.username, 'crystal123')}>
                <strong>{d.label}</strong>
                <span>{d.role} · {d.username}</span>
              </button>
            ))}
          </div>
          <p className="muted small">Every employee can sign in with their first name in lower case, e.g. <code>aarav</code>, <code>kabir</code>.</p>
        </div>}
      </div>
    </main>
  );
}
