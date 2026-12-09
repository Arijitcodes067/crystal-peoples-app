import { db } from '@/lib/db';
import { json, fail, requireUser, serverError } from '@/lib/http';
import { aiEnabled, generateJSON, S } from '@/lib/ai';
import { average } from '@/lib/scores';
import { currentMonth, shiftMonth, monthLabel } from '@/lib/months';

export const maxDuration = 30;

const SYSTEM = `You are an HR assistant for one team's monthly performance reviews.
Answer the manager's question using ONLY the data provided: the team roster, every review, and the
pre-computed facts. If the data cannot answer it, say so plainly. Never guess or invent.
Be concise: a direct one or two sentence answer, then a short list if helpful. When listing people,
include the relevant number (score, average or month). Plain text only, no markdown symbols like ** or #.
Use "- " at the start of a line for list items.`;

const SCHEMA = S.obj({
  answer: S.str(),
  employees_mentioned: S.arr(S.str('Full names of employees the answer refers to')),
});

export async function POST(req) {
  const { response } = await requireUser('manager');
  if (response) return response;
  try {
    const { question } = await req.json();
    const q = String(question || '').trim();
    if (q.length < 3) return fail('Ask a question.');
    if (q.length > 500) return fail('Keep the question under 500 characters.');

    const [emp, rev] = await Promise.all([
      db().from('employees').select('id, full_name, title, department').eq('role', 'employee').order('full_name'),
      db().from('reviews').select('employee_id, review_month, output_quality, attendance, teamwork, comment').order('review_month'),
    ]);
    if (emp.error) throw emp.error;
    if (rev.error) throw rev.error;

    const cur = currentMonth();
    const prev = shiftMonth(cur, -1);
    const byId = Object.fromEntries(emp.data.map((e) => [e.id, { ...e, reviews: [] }]));
    for (const r of rev.data) byId[r.employee_id]?.reviews.push(r);
    const people = Object.values(byId);

    const notReviewed = people.filter((p) => !p.reviews.some((r) => r.review_month === cur)).map((p) => p.full_name);

    const pendingQuestion = /^(?:who (?:has(?: not|n'?t) been|isn'?t|is not) reviewed|(?:show|list)(?: me)? (?:the )?(?:pending|missing) reviews)(?: (?:for |in )?this month)?[?.!]?$/i;
    if (pendingQuestion.test(q)) {
      return json({
        answer: `${notReviewed.length} of ${people.length} people have not been reviewed for ${monthLabel(cur)}:\n${notReviewed.map((n) => `- ${n}`).join('\n')}`,
        employees_mentioned: notReviewed,
        source: 'rules',
      });
    }
    if (!aiEnabled()) {
      return json({ answer: 'Set GEMINI_API_KEY to ask free-form questions. Without it, only "Who hasn\'t been reviewed this month?" can be answered.', employees_mentioned: [], source: 'rules' });
    }

    const roster = people.map((p) => {
      const lines = p.reviews.map((r) => `    ${r.review_month.slice(0, 7)}: OQ ${r.output_quality}, Att ${r.attendance}, Team ${r.teamwork}, avg ${average(r)}. "${r.comment}"`);
      return `- ${p.full_name} (${p.title}, ${p.department})\n${lines.join('\n') || '    no reviews yet'}`;
    }).join('\n');

    const prompt = `Today: ${new Date().toISOString().slice(0, 10)}. Current review month: ${monthLabel(cur)} (${cur.slice(0, 7)}). Previous month: ${monthLabel(prev)}.
Scores are 1-5. OQ = Output Quality, Att = Attendance, Team = Teamwork.

Pre-computed facts:
- Team size: ${people.length}
- Reviewed for ${monthLabel(cur)}: ${people.length - notReviewed.length}
- Not yet reviewed for ${monthLabel(cur)}: ${notReviewed.join(', ') || 'none'}

Team and reviews:
${roster}

Question: ${q}`;

    try {
      const ai = await generateJSON({ system: SYSTEM, prompt, schema: SCHEMA });
      return json({ ...ai, source: 'ai' });
    } catch (err) {
      console.error(err);
      return fail(err.message, 502);
    }
  } catch (err) {
    return serverError(err);
  }
}
