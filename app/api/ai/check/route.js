import { db } from '@/lib/db';
import { json, fail, requireUser, serverError } from '@/lib/http';
import { aiEnabled, generateJSON, S } from '@/lib/ai';
import { checkReviewRules, rulesFeedbackResult } from '@/lib/heuristics';
import { DIMENSIONS } from '@/lib/scores';
import { monthLabel } from '@/lib/months';

export const maxDuration = 30;

const SYSTEM = `You are a feedback coach inside an internal performance review tool.
A manager has scored an employee from 1 to 5 on Output Quality, Attendance and Teamwork
(1 = well below expectations, 3 = meets, 5 = outstanding) and written one comment.
Before it is submitted, you check two things:

1. Consistency: does each score match what the comment says about that area? Flag only real
   mismatches, for example "Teamwork 2/5" with a comment praising collaboration, or a 5/5 the
   comment never justifies. Also flag a big change from last month that the comment does not explain.
   Do not flag a dimension the comment fairly supports.
2. Specificity: is it feedback the employee can act on? Good feedback names concrete examples,
   impact, and for low scores, what good looks like next month.

Then write suggested_comment: an improved version of the manager's comment.
Hard rules for suggested_comment:
- Use only facts present in the manager's comment or the review history. Never invent projects,
  numbers, dates, people or events.
- Where a concrete detail is missing, insert a short placeholder in square brackets for the manager
  to fill in, e.g. "[example of a missed deadline]".
- Keep the manager's tone and judgement; make it clearer, specific and constructive. 2-5 sentences,
  addressed about the employee in the third person, plain English.
- If the original comment is already specific and consistent, return it with at most light edits.
Keep every flag and issue to one short sentence.`;

const SCHEMA = S.obj({
  verdict: S.enum(['ready', 'needs_attention'], 'ready only if there are no consistency flags and the comment is at least somewhat specific'),
  summary: S.str('One sentence overall assessment for the manager'),
  consistency_flags: S.arr(S.obj({ dimension: S.str(), issue: S.str() })),
  specificity: S.enum(['specific', 'somewhat', 'vague']),
  specificity_issues: S.arr(S.str()),
  suggested_comment: S.str(),
});

export async function POST(req) {
  const { response } = await requireUser('manager');
  if (response) return response;
  try {
    const { employeeId, month, scores, comment } = await req.json();
    if (!employeeId || !month || !scores) return fail('Missing review details.');
    if (!comment || comment.trim().length < 3) return fail('Write a comment first, then check it.');

    const [{ data: person, error: e1 }, { data: history, error: e2 }] = await Promise.all([
      db().from('employees').select('full_name, title').eq('id', employeeId).single(),
      db().from('reviews')
        .select('review_month, output_quality, attendance, teamwork, comment')
        .eq('employee_id', employeeId)
        .lt('review_month', month)
        .order('review_month', { ascending: false })
        .limit(3),
    ]);
    if (e1) throw e1;
    if (e2) throw e2;

    const rules = checkReviewRules({ scores, comment, previous: history[0] });
    const fallback = { ...rulesFeedbackResult(rules), source: 'rules' };
    if (!aiEnabled()) return json({ ...fallback, notice: 'AI key not set: showing rule-based checks only.' });

    const scoreLines = DIMENSIONS.map((d) => `${d.label}: ${scores[d.key]}/5`).join('\n');
    const historyLines = history.length
      ? history.map((h) => `- ${monthLabel(h.review_month)}: Output Quality ${h.output_quality}, Attendance ${h.attendance}, Teamwork ${h.teamwork}. "${h.comment}"`).join('\n')
      : '- No earlier reviews.';
    const ruleLines = [
      ...rules.flags.map((f) => `- ${f.issue}`),
      ...rules.changes.map((c) => `- ${c.dimension} moved from ${c.from} to ${c.to} since last month.`),
      ...rules.issues.map((i) => `- ${i}`),
    ].join('\n') || '- none';

    const prompt = `Employee: ${person.full_name} (${person.title})
Review month: ${monthLabel(month)}

Scores this month:
${scoreLines}

Manager's comment:
"""${comment.trim()}"""

Previous reviews (newest first):
${historyLines}

Automatic keyword checks raised (may contain false positives; confirm or ignore):
${ruleLines}`;

    try {
      const ai = await generateJSON({ system: SYSTEM, prompt, schema: SCHEMA });
      return json({ ...ai, source: 'ai' });
    } catch (err) {
      console.error(err);
      return json({ ...fallback, notice: `${err.message} Showing rule-based checks only.` });
    }
  } catch (err) {
    return serverError(err);
  }
}
