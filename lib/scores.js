// Shared between server and client: score dimensions and simple trend maths.

export const DIMENSIONS = [
  { key: 'output_quality', label: 'Output Quality' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'teamwork', label: 'Teamwork' },
];

export const SCORE_LABELS = {
  1: 'Well below expectations',
  2: 'Below expectations',
  3: 'Meets expectations',
  4: 'Above expectations',
  5: 'Outstanding',
};

export function average(review) {
  if (!review) return null;
  const sum = DIMENSIONS.reduce((s, d) => s + Number(review[d.key] || 0), 0);
  return Math.round((sum / DIMENSIONS.length) * 10) / 10;
}

export function scoreTone(score) {
  if (score == null) return 'none';
  if (score < 2.5) return 'low';
  if (score < 3.5) return 'mid';
  return 'high';
}

// Deterministic trend facts the AI is given, so it describes real numbers
// instead of guessing them. `reviews` may be in any order.
export function trendStats(reviews, window = 3) {
  const sorted = [...reviews].sort((a, b) => a.review_month.localeCompare(b.review_month));
  const recent = sorted.slice(-window);
  const dims = DIMENSIONS.map((d) => {
    const values = recent.map((r) => r[d.key]);
    const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
    const change = values.length >= 2 ? values[values.length - 1] - values[0] : 0;
    let direction = 'steady';
    if (change >= 1) direction = 'improving';
    if (change <= -1) direction = 'declining';
    return {
      key: d.key,
      label: d.label,
      values,
      average: avg == null ? null : Math.round(avg * 10) / 10,
      change,
      direction,
      latest: values[values.length - 1] ?? null,
    };
  });
  const overall = recent.map(average);
  return {
    months: recent.map((r) => r.review_month),
    reviewCount: reviews.length,
    dimensions: dims,
    overall,
    overallAverage: overall.length
      ? Math.round((overall.reduce((a, b) => a + b, 0) / overall.length) * 10) / 10
      : null,
  };
}
