'use client';

import { api } from '@/lib/client';

export default function Header({ user, subtitle }) {
  async function logout() {
    await api('/api/logout', { method: 'POST' });
    window.location.href = '/';
  }
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">◆</span> Crystal People
        {subtitle && <span className="brand-sub">{subtitle}</span>}
      </div>
      <div className="topbar-right">
        <span className="muted">{user.name}</span>
        <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
      </div>
    </header>
  );
}
