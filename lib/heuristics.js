// Rule-based checks. They run on every review check (instantly, for free) and
// are also the fallback when the AI is unavailable. The AI gets these facts
// as input so it can explain them and catch what keywords miss.

import { DIMENSIONS, average } from './scores';

const DIMENSION_WORDS = {
  output_quality: ['quality', 'output', 'deliver', 'report', 'work', 'error', 'bug', 'accura', 'analysis', 'rework', 'shipped', 'code', 'deadline', 'deliverable'],
  attendance: ['attendance', 'absent', 'absence', 'late', 'on time', 'punctual', 'leave', 'stand-up', 'standup', 'log in', 'logged in', 'missed', 'present', 'availability'],
  teamwork: ['team', 'collaborat', 'help', 'support', 'mentor', 'communicat', 'peer', 'paired', 'share', 'review', 'conflict', 'together', 'colleague'],
};

const POSITIVE = ['excellent', 'great', 'outstanding', 'strong', 'good', 'improved', 'improving', 'reliable', 'always', 'helpful', 'clean', 'early', 'on time', 'well', 'impressive', 'dependable', 'proactive', 'collaborative'];
const NEGATIVE = ['poor', 'missed', 'late', 'absent', 'error', 'bug', 'rework', 'struggl', 'needs to', 'needs improvement', 'not', 'rarely', 'never', 'slipped', 'dismissive', 'tense', 'concern', 'delay', 'weak', 'unplanned', 'without notice', 'rushed'];

const GENERIC_PHRASES = ['good work', 'keep it up', 'needs improvement', 'did the job', 'average month', 'nice work', 'well done', 'good job', 'as always', 'good month', 'great job', 'okay'];

function sentences(text) {
  return text.toLowerCase().split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

function countHits(text, words) {
  return words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);
}

function sentiment(text) {
  return countHits(text, POSITIVE) - countHits(text, NEGATIVE);
}

export function checkReviewRules({ scores, comment, previous }) {
  const text = (comment || '').trim();
  const lower = text.toLowerCase();
  const parts = sentences(text);
  const flags = [];

  for (const d of DIMENSIONS) {
    const score = Number(scores[d.key]);
    const related = parts.filter((s) => DIMENSION_WORDS[d.key].some((w) => s.includes(w)));
    const tone = related.reduce((n, s) => n + sentiment(s), 0);
    if (related.length && score <= 2 && tone > 0) {
      flags.push({ dimension: d.label, issue: `Scored ${score}/5, but the comment about ${d.label.toLowerCase()} reads as positive.` });
    } else if (related.length && score >= 4 && tone < 0) {
      flags.push({ dimension: d.label, issue: `Scored ${score}/5, but the comment about ${d.label.toLowerCase()} reads as negative.` });
    } else if (!related.length && (score <= 2 || score === 5)) {
      flags.push({ dimension: d.label, issue: `Scored ${score}/5 but the comment doesn't mention ${d.label.toLowerCase()}. Extreme scores need a reason the employee can act on.` });
    }
  }

  // Big changes versus last month with no explanation.
  const changes = [];
  if (previous) {
    for (const d of DIMENSIONS) {
      const delta = Number(scores[d.key]) - Number(previous[d.key]);
      if (Math.abs(delta) >= 2) {
        changes.push({ dimension: d.label, from: previous[d.key], to: Number(scores[d.key]) });
      }
    }
  }

  const issues = [];
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 12) issues.push('Very short. Say what happened, with at least one concrete example.');
  const generic = GENERIC_PHRASES.filter((p) => lower.includes(p));
  if (generic.length) issues.push(`Uses generic phrases (${generic.map((g) => `"${g}"`).join(', ')}) that don't tell the employee what to repeat or change.`);
  if (!/\d/.test(text) && !/\b(project|report|client|deck|dashboard|release|meeting|study|deadline)\b/i.test(text)) {
    issues.push('No specific example (a project, deliverable, date or number).');
  }
  if (Math.min(...DIMENSIONS.map((d) => Number(scores[d.key]))) <= 2 && !/\b(should|next|try|focus|goal|plan|aim|need|could|would like)\b/i.test(text)) {
    issues.push('A low score with no next step. Add what good looks like next month.');
  }

  const specificity = issues.length === 0 ? 'specific' : issues.length === 1 ? 'somewhat' : 'vague';
  return { flags, changes, issues, specificity };
}

export function rulesFeedbackResult(rules) {
  const changeFlags = rules.changes.map((c) => ({
    dimension: c.dimension,
    issue: `Moved from ${c.from} to ${c.to} since last month. Mention what changed.`,
  }));
  const consistency = [...rules.flags, ...changeFlags];
  return {
    verdict: consistency.length || rules.specificity === 'vague' ? 'needs_attention' : 'ready',
    consistency_flags: consistency,
    specificity: rules.specificity,
    specificity_issues: rules.issues,
    suggested_comment: '',
    summary: consistency.length
      ? 'Some scores and the comment may not line up. Check the flags below.'
      : rules.issues.length
        ? 'Scores and comment line up, but the feedback could be more specific.'
        : 'Scores and comment line up, and the feedback is specific.',
  };
}

function list(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function rulesSummary(stats) {
  const improving = stats.dimensions.filter((d) => d.direction === 'improving').map((d) => d.label);
  const declining = stats.dimensions.filter((d) => d.direction === 'declining').map((d) => d.label);
  const strong = stats.dimensions.filter((d) => d.average >= 4).map((d) => d.label);
  const weak = stats.dimensions.filter((d) => d.average != null && d.average < 3).map((d) => d.label);
  const n = stats.months.length;
  const bits = [`Average score over the last ${n === 1 ? 'review' : `${n} reviews`} is ${stats.overallAverage}/5.`];
  if (improving.length) bits.push(`Improving in ${list(improving)}.`);
  if (declining.length) bits.push(`Declining in ${list(declining)}.`);
  if (!improving.length && !declining.length) bits.push('Scores have been steady.');
  return {
    headline: declining.length ? 'Needs attention' : improving.length ? 'Improving' : 'Steady',
    summary: bits.join(' '),
    strengths: strong,
    focus_areas: [...new Set([...weak, ...declining])],
    actions: [],
  };
}

export { average };
