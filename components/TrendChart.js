'use client';

import { DIMENSIONS } from '@/lib/scores';
import { monthLabel } from '@/lib/months';

const COLORS = { output_quality: '#2563eb', attendance: '#d97706', teamwork: '#0d9488' };

// Small SVG line chart of the three scores over time (oldest on the left).
export default function TrendChart({ reviews, limit = 6 }) {
  const data = [...reviews].sort((a, b) => a.review_month.localeCompare(b.review_month)).slice(-limit);
  if (data.length < 2) return null;

  const W = 600, H = 180, L = 44, R = 40, T = 12, B = 28;
  const x = (i) => L + (i * (W - L - R)) / (data.length - 1);
  const y = (v) => T + ((5 - v) * (H - T - B)) / 4;

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Score trend chart">
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="grid" />
            <text x={L - 10} y={y(v) + 4} className="axis" textAnchor="end">{v}</text>
          </g>
        ))}
        {data.map((r, i) => (
          <text key={r.review_month} x={x(i)} y={H - 8} className="axis" textAnchor="middle">
            {monthLabel(r.review_month, 'short')}
          </text>
        ))}
        {DIMENSIONS.map((d, di) => {
          // Nudge overlapping lines apart a little so all three stay visible.
          const off = (di - 1) * 2.5;
          const pts = data.map((r, i) => `${x(i)},${y(r[d.key]) + off}`).join(' ');
          return (
            <g key={d.key}>
              <polyline points={pts} fill="none" stroke={COLORS[d.key]} strokeWidth="2.5" strokeLinejoin="round" />
              {data.map((r, i) => (
                <circle key={i} cx={x(i)} cy={y(r[d.key]) + off} r="4" fill="#fff" stroke={COLORS[d.key]} strokeWidth="2">
                  <title>{`${d.label}, ${monthLabel(r.review_month)}: ${r[d.key]}/5`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="legend">
        {DIMENSIONS.map((d) => (
          <span key={d.key}><i style={{ background: COLORS[d.key] }} /> {d.label}</span>
        ))}
      </figcaption>
    </figure>
  );
}
