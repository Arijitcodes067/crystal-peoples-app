'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { average, DIMENSIONS, scoreTone } from '@/lib/scores';
import { monthLabel } from '@/lib/months';
import Header from './Header';
import SummaryCard from './SummaryCard';
import TrendChart from './TrendChart';
import Timeline from './Timeline';

export default function EmployeeDashboard({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/reviews').then(setData).catch((err) => setError(err.message));
  }, []);

  const reviews = data?.reviews || [];
  const latest = reviews[0];

  return (
    <>
      <Header user={user} subtitle="My check-ins" />
      <main className="container narrow">
        {error && <p className="error card">{error}</p>}
        {!data && !error && <div className="card skeleton"><span /><span /><span /></div>}

        {data && (
          <>
            <div className="person">
              <div className="avatar">{data.employee.full_name.split(' ').map((p) => p[0]).join('')}</div>
              <div>
                <h2>Hi {data.employee.full_name.split(' ')[0]}</h2>
                <p className="muted">{data.employee.title} · {data.employee.department}</p>
              </div>
            </div>

            {latest && (
              <div className="stats">
                <div className="stat card">
                  <span className="muted small">Latest review · {monthLabel(latest.review_month)}</span>
                  <strong className={`text-${scoreTone(average(latest))}`}>{average(latest)} / 5</strong>
                </div>
                {DIMENSIONS.map((d) => (
                  <div className="stat card" key={d.key}>
                    <span className="muted small">{d.label}</span>
                    <strong className={`text-${scoreTone(latest[d.key])}`}>{latest[d.key]}</strong>
                  </div>
                ))}
              </div>
            )}

            <SummaryCard audience="employee" />

            {reviews.length >= 2 && (
              <section className="card">
                <h3>Score trend</h3>
                <TrendChart reviews={reviews} />
              </section>
            )}

            <section>
              <h3 className="section-title">Feedback timeline</h3>
              <Timeline reviews={reviews} reviewerName="Your manager" emptyText="You haven't been reviewed yet. Your monthly check-ins will appear here." />
            </section>
          </>
        )}
      </main>
    </>
  );
}
