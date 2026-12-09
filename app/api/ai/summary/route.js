import { db } from '@/lib/db';
import { json, fail, requireUser, serverError } from '@/lib/http';
import { aiEnabled, generateJSON, S } from '@/lib/ai';
import { rulesSummary } from '@/lib/heuristics';
import { trendStats } from '@/lib/scores';
import { monthLabel } from '@/lib/months';

export const maxDuration = 30;

const SYSTEM = `You write short performance trend summaries for an internal review tool.
You get an employee's last few monthly reviews (scores 1-5 on Output Quality, Attendance,
Teamwork, plus the manager's comment) and pre-computed trend numbers.

Write for the employee and their manager: warm, direct, plain English, no corporate filler.
- headline: 2-4 words, e.g. "Steady and strong", "Attendance slipping", "Clear improvement".
- summary: 2-3 sentences on the trend across the months. Reference real movements in the numbers
  and themes from the comments. Do not restate every score.
- strengths: 1-3 short items grounded in the reviews.
- focus_areas: 0-3 short items for areas scoring below 3.5 on average or declining. Empty if none.
- actions: one practical, specific action for each focus area, something the employee could start
  this month (e.g. "Use the QA checklist before submitting each report"). Base actions on what the
  comments say went wrong. Do not invent facts, projects or people. Empty if no focus areas.
Use only the data given. If there is only one review, say the trend will be clearer after more months.`;

const SCHEMA = S.obj({
  headline: S.str(),
  summary: S.str(),
  strengths: S.arr(S.str()),
  focus_areas: S.arr(S.str()),
  actions: S.arr(S.obj({ area: S.str(), action: S.str() })),
});

// GET ?employeeId= — managers can ask about anyone, employees only about themselves.
export async function GET(req) {
  const { session, response } = await requireUser();
  if (response) return response;
  try {
    const params = new URL(req.url).searchParams;
    const employeeId = session.role === 'manager' ? params.get('employeeId') : session.id;
    const refresh = params.get('refresh') === '1';
    if (!employeeId) return fail('Choose an employee.');

    const { data: reviews, error } = await db()
      .from('reviews')
      .select('id, review_month, output_quality, attendance, teamwork, comment, updated_at')
      .eq('employee_id', employeeId)
      .order('review_month', { ascending: false })
      .limit(3);
    if (error) throw error;
    if (!reviews.length) return json({ empty: true });

    const stats = trendStats(reviews);
    // Same reviews => same summary: reuse the cached one instead of calling the AI again.
    const signature = reviews.map((r) => `${r.id}:${r.updated_at}`).join('|');

    if (!refresh) {
      const { data: cached } = await db().from('ai_summaries').select('signature, payload').eq('employee_id', employeeId).maybeSingle();
      if (cached?.signature === signature) return json({ ...cached.payload, stats, cached: true });
    }

    const fallback = { ...rulesSummary(stats), source: 'rules' };
    if (!aiEnabled()) return json({ ...fallback, stats, notice: 'AI key not set: showing a basic summary.' });

    const prompt = `Reviews, oldest first:
${[...reviews].reverse().map((r) => `- ${monthLabel(r.review_month)}: Output Quality ${r.output_quality}, Attendance ${r.attendance}, Teamwork ${r.teamwork}. Comment: "${r.comment}"`).join('\n')}

Trend numbers over these months:
${stats.dimensions.map((d) => `- ${d.label}: ${d.values.join(' -> ')} (average ${d.average}, ${d.direction})`).join('\n')}
- Overall average: ${stats.overallAverage}/5`;

    try {
      const ai = await generateJSON({ system: SYSTEM, prompt, schema: SCHEMA });
      const payload = { ...ai, source: 'ai' };
      await db().from('ai_summaries').upsert({ employee_id: employeeId, signature, payload, created_at: new Date().toISOString() });
      return json({ ...payload, stats });
    } catch (err) {
      console.error(err);
      return json({ ...fallback, stats, notice: `${err.message} Showing a basic summary.` });
    }
  } catch (err) {
    return serverError(err);
  }
}
