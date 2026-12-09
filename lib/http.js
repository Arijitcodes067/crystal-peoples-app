import { NextResponse } from 'next/server';
import { getSession } from './session';

export function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

// Returns { session } or { response } (an error response to return immediately).
export async function requireUser(role) {
  const session = await getSession();
  if (!session) return { response: fail('Please log in.', 401) };
  if (role && session.role !== role) return { response: fail('Not allowed.', 403) };
  return { session };
}

export function serverError(err) {
  console.error(err);
  return fail(err?.message || 'Something went wrong.', 500);
}
