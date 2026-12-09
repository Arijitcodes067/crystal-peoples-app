import { db } from '@/lib/db';
import { setSession } from '@/lib/session';
import { json, fail, serverError } from '@/lib/http';

// Hardcoded demo login: every seeded user shares one demo password.
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'crystal123';

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) return fail('Enter a username and password.');
    if (password !== DEMO_PASSWORD) return fail('Wrong username or password.', 401);

    const { data: user, error } = await db()
      .from('employees')
      .select('id, username, full_name, role')
      .eq('username', String(username).trim().toLowerCase())
      .maybeSingle();
    if (error) throw error;
    if (!user) return fail('Wrong username or password.', 401);

    await setSession(user);
    return json({ role: user.role });
  } catch (err) {
    return serverError(err);
  }
}
