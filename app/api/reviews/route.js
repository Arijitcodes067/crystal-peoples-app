import { db, REVIEW_COLUMNS } from '@/lib/db';
import { json, fail, requireUser, serverError } from '@/lib/http';
import { DIMENSIONS } from '@/lib/scores';
import { isValidMonthKey, currentMonth } from '@/lib/months';

// GET: an employee's own reviews (managers may pass ?employeeId=).
export async function GET(req) {
  const { session, response } = await requireUser();
  if (response) return response;
  try {
    const requested = new URL(req.url).searchParams.get('employeeId');
    const employeeId = session.role === 'manager' && requested ? requested : session.id;

    const [person, reviews] = await Promise.all([
      db().from('employees').select('id, full_name, title, department').eq('id', employeeId).maybeSingle(),
      db().from('reviews').select(REVIEW_COLUMNS).eq('employee_id', employeeId).order('review_month', { ascending: false }),
    ]);
    if (person.error) throw person.error;
    if (reviews.error) throw reviews.error;
    if (!person.data) return fail('Employee not found.', 404);
    return json({ employee: person.data, reviews: reviews.data });
  } catch (err) {
    return serverError(err);
  }
}

// POST: manager creates or updates the review for one employee and month.
export async function POST(req) {
  const { session, response } = await requireUser('manager');
  if (response) return response;
  try {
    const body = await req.json();
    const { employeeId, month, comment } = body;
    if (!employeeId) return fail('Choose an employee.');
    if (!isValidMonthKey(month)) return fail('Choose a valid month.');
    if (month > currentMonth()) return fail("You can't review a future month.");

    const row = {
      employee_id: employeeId,
      reviewer_id: session.id,
      review_month: month,
      comment: String(comment || '').trim(),
      updated_at: new Date().toISOString(),
    };
    for (const d of DIMENSIONS) {
      const v = Number(body.scores?.[d.key]);
      if (!Number.isInteger(v) || v < 1 || v > 5) return fail(`Give ${d.label} a score from 1 to 5.`);
      row[d.key] = v;
    }
    if (row.comment.length < 10) return fail('Add a written comment (at least a sentence).');
    if (row.comment.length > 2000) return fail('Keep the comment under 2000 characters.');

    const { data, error } = await db()
      .from('reviews')
      .upsert(row, { onConflict: 'employee_id,review_month' })
      .select(REVIEW_COLUMNS)
      .single();
    if (error) throw error;
    return json({ review: data });
  } catch (err) {
    return serverError(err);
  }
}
