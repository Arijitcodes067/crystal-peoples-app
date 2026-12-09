import { db, REVIEW_COLUMNS } from '@/lib/db';
import { json, requireUser, serverError } from '@/lib/http';

// Manager only: the team plus every review, for the dashboard.
export async function GET() {
  const { response } = await requireUser('manager');
  if (response) return response;
  try {
    const [emp, rev] = await Promise.all([
      db().from('employees').select('id, username, full_name, title, department').eq('role', 'employee').order('full_name'),
      db().from('reviews').select(REVIEW_COLUMNS).order('review_month', { ascending: false }),
    ]);
    if (emp.error) throw emp.error;
    if (rev.error) throw rev.error;
    return json({ employees: emp.data, reviews: rev.data });
  } catch (err) {
    return serverError(err);
  }
}
