'use client';

import { monthLabel } from '@/lib/months';
import { ScoreRow } from './Score';

export default function Timeline({ reviews, reviewerName = 'Manager', emptyText = 'No reviews yet.' }) {
  if (!reviews.length) return <p className="muted">{emptyText}</p>;
  const sorted = [...reviews].sort((a, b) => b.review_month.localeCompare(a.review_month));
  return (
    <ol className="timeline">
      {sorted.map((r) => (
        <li key={r.id} className="timeline-item">
          <div className="timeline-dot" />
          <div className="timeline-body card">
            <div className="timeline-head">
              <h4>{monthLabel(r.review_month)}</h4>
              <span className="muted small">
                Reviewed {new Date(r.updated_at || r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <ScoreRow review={r} />
            <blockquote className="comment">
              {r.comment}
              <footer>— {reviewerName}</footer>
            </blockquote>
          </div>
        </li>
      ))}
    </ol>
  );
}
