'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';
import { average, scoreTone } from '@/lib/scores';
import { currentMonth, shiftMonth, monthLabel } from '@/lib/months';
import Header from './Header';
import ReviewForm from './ReviewForm';
import SummaryCard from './SummaryCard';
import TrendChart from './TrendChart';
import Timeline from './Timeline';
import AskHR from './AskHR';

export default function ManagerDashboard({ user }) {
  const [employees, setEmployees] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [month, setMonth] = useState(currentMonth());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api('/api/employees')
      .then(({ employees, reviews }) => {
        setEmployees(employees);
        setReviews(reviews);
        const pending = employees.find((e) => !reviews.some((r) => r.employee_id === e.id && r.review_month === currentMonth()));
        setSelectedId((pending || employees[0])?.id ?? null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const byEmployee = useMemo(() => {
    const map = {};
    for (const r of reviews) (map[r.employee_id] ||= []).push(r);
    for (const id in map) map[id].sort((a, b) => b.review_month.localeCompare(a.review_month));
    return map;
  }, [reviews]);

  const cur = currentMonth();
  const prev = shiftMonth(cur, -1);
  const reviewedFor = (id, m) => (byEmployee[id] || []).some((r) => r.review_month === m);
  const latest = (id) => (byEmployee[id] || [])[0];

  const stats = useMemo(() => {
    const done = employees.filter((e) => reviewedFor(e.id, cur)).length;
    const prevReviews = reviews.filter((r) => r.review_month === prev);
    const prevAvg = prevReviews.length ? (prevReviews.reduce((s, r) => s + average(r), 0) / prevReviews.length).toFixed(1) : '–';
    const attention = employees.filter((e) => {
      const l = latest(e.id);
      return l && average(l) < 3;
    }).length;
    return { done, prevAvg, attention };
  }, [employees, reviews]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = employees.filter((e) => {
    if (search && !`${e.full_name} ${e.title} ${e.department}`.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'pending') return !reviewedFor(e.id, month);
    if (filter === 'attention') return latest(e.id) && average(latest(e.id)) < 3;
    return true;
  });

  const selected = employees.find((e) => e.id === selectedId);
  const selectedReviews = byEmployee[selectedId] || [];
  const existing = useMemo(() => selectedReviews.find((r) => r.review_month === month) || null, [selectedReviews, month]);

  function onSaved(review) {
    setReviews((rs) => [review, ...rs.filter((r) => r.id !== review.id)]);
    setVersion((v) => v + 1);
  }

  return (
    <>
      <Header user={user} subtitle="Manager" />
      <main className="container">
        {error && <p className="error card">{error}</p>}

        <div className="stats">
          <div className="stat card">
            <span className="muted small">Reviewed for {monthLabel(cur)}</span>
            <strong>{stats.done} / {employees.length}</strong>
            <div className="bar"><div style={{ width: `${employees.length ? (stats.done / employees.length) * 100 : 0}%` }} /></div>
          </div>
          <div className="stat card">
            <span className="muted small">Team average, {monthLabel(prev)}</span>
            <strong>{stats.prevAvg}</strong>
          </div>
          <div className="stat card">
            <span className="muted small">Latest average below 3</span>
            <strong className={stats.attention ? 'text-low' : ''}>{stats.attention}</strong>
          </div>
        </div>

        <AskHR />

        <div className="layout">
          <aside className="card team">
            <h3>Team</h3>
            <input className="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, role, department" />
            <div className="tabs">
              {[
                ['all', 'All'],
                ['pending', 'Not reviewed'],
                ['attention', 'Below 3'],
              ].map(([k, label]) => (
                <button key={k} className={`tab ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
            <p className="muted tiny">Status shown for {monthLabel(month)}</p>
            {loading ? (
              <div className="skeleton"><span /><span /><span /></div>
            ) : (
              <ul className="team-list">
                {visible.map((e) => {
                  const l = latest(e.id);
                  const done = reviewedFor(e.id, month);
                  return (
                    <li key={e.id}>
                      <button className={`member ${e.id === selectedId ? 'active' : ''}`} onClick={() => setSelectedId(e.id)}>
                        <span className="member-main">
                          <strong>{e.full_name}</strong>
                          <span className="muted small">{e.title}</span>
                        </span>
                        <span className="member-side">
                          {l && <span className={`dot-score tone-${scoreTone(average(l))}`}>{average(l)}</span>}
                          <span className={`status ${done ? 'done' : 'pending'}`}>{done ? 'Reviewed' : 'Pending'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
                {!visible.length && <li className="muted small">No one matches.</li>}
              </ul>
            )}
          </aside>

          <section className="detail">
            {selected ? (
              <>
                <div className="person">
                  <div className="avatar">{selected.full_name.split(' ').map((p) => p[0]).join('')}</div>
                  <div>
                    <h2>{selected.full_name}</h2>
                    <p className="muted">{selected.title} · {selected.department}</p>
                  </div>
                </div>
                <ReviewForm key={`${selected.id}:${month}`} employee={selected} month={month} onMonthChange={setMonth} existing={existing} onSaved={onSaved} />
                <SummaryCard key={selected.id} employeeId={selected.id} version={version} />
                {selectedReviews.length >= 2 && (
                  <section className="card">
                    <h3>Score trend</h3>
                    <TrendChart reviews={selectedReviews} />
                  </section>
                )}
                <section>
                  <h3 className="section-title">History</h3>
                  <Timeline reviews={selectedReviews} reviewerName={user.name} />
                </section>
              </>
            ) : (
              !loading && <p className="muted">Choose someone from the team list.</p>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
