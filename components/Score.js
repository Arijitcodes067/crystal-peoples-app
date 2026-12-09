'use client';

import { DIMENSIONS, SCORE_LABELS, scoreTone, average } from '@/lib/scores';

export function ScorePill({ value, label }) {
  return (
    <span className={`pill tone-${scoreTone(value)}`} title={label ? `${label}: ${SCORE_LABELS[Math.round(value)] || ''}` : undefined}>
      {label && <span className="pill-label">{label}</span>}
      <strong>{value ?? '–'}</strong>
    </span>
  );
}

export function ScoreRow({ review }) {
  return (
    <div className="score-row">
      {DIMENSIONS.map((d) => (
        <ScorePill key={d.key} label={d.label} value={review[d.key]} />
      ))}
      <span className="avg">Avg <strong>{average(review)}</strong></span>
    </div>
  );
}

export function ScorePicker({ dimension, value, onChange }) {
  return (
    <div className="picker">
      <div className="picker-head">
        <span>{dimension.label}</span>
        <span className="muted small">{value ? SCORE_LABELS[value] : 'Not scored'}</span>
      </div>
      <div className="picker-buttons" role="radiogroup" aria-label={dimension.label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            role="radio"
            aria-checked={value === n}
            className={`score-btn ${value === n ? `active tone-${scoreTone(n)}` : ''}`}
            onClick={() => onChange(n)}
            title={SCORE_LABELS[n]}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
