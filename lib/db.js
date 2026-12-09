import { createClient } from '@supabase/supabase-js';

let client;

// Server-only Supabase client. Never import this from a client component.
export function db() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error('Supabase is not configured: set SUPABASE_URL and SUPABASE_SECRET_KEY.');
    }
    client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

export const REVIEW_COLUMNS =
  'id, employee_id, reviewer_id, review_month, output_quality, attendance, teamwork, comment, created_at, updated_at';
