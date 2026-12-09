import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE = 'cp_session';
const WEEK = 7 * 24 * 60 * 60;

function secret() {
  const configured = process.env.SESSION_SECRET;
  if (configured && configured.length >= 32 && configured !== 'change-me-to-a-long-random-string') {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Set SESSION_SECRET to a random string of at least 32 characters.');
  }
  return 'dev-only-insecure-secret-change-me';
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verify(token) {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  let expected;
  try {
    expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getSession() {
  const store = await cookies();
  return verify(store.get(COOKIE)?.value);
}

export async function setSession(user) {
  const store = await cookies();
  const token = sign({
    id: user.id,
    role: user.role,
    name: user.full_name,
    exp: Date.now() + WEEK * 1000,
  });
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: WEEK,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE);
}
