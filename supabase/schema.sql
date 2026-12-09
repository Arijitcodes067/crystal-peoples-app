-- Crystal People (Lite) — database schema
-- Run this first in Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists pgcrypto;

-- People who can log in. Hardcoded demo users are inserted by seed.sql.
create table if not exists employees (
  id          uuid primary key default gen_random_uuid(),
  username    text unique not null,
  full_name   text not null,
  role        text not null check (role in ('manager', 'employee')),
  title       text,
  department  text,
  created_at  timestamptz not null default now()
);

-- One row per employee per month.
create table if not exists reviews (
  id              uuid primary key default gen_random_uuid(),
  employee_id     uuid not null references employees(id) on delete cascade,
  reviewer_id     uuid references employees(id) on delete set null,
  review_month    date not null check (extract(day from review_month) = 1),
  output_quality  smallint not null check (output_quality between 1 and 5),
  attendance      smallint not null check (attendance between 1 and 5),
  teamwork        smallint not null check (teamwork between 1 and 5),
  comment         text not null default '',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (employee_id, review_month)
);

create index if not exists reviews_employee_month_idx on reviews (employee_id, review_month desc);

-- Cache for AI trend summaries, so the free AI quota isn't spent on every page view.
create table if not exists ai_summaries (
  employee_id  uuid primary key references employees(id) on delete cascade,
  signature    text not null,
  payload      jsonb not null,
  created_at   timestamptz not null default now()
);

-- Row Level Security on, with no policies: the public anon key can read nothing.
-- The app talks to Supabase only from server-side API routes using the service key.
alter table employees    enable row level security;
alter table reviews      enable row level security;
alter table ai_summaries enable row level security;

-- Opt these tables into the Data API for the server's role.
grant select on public.employees to service_role;
grant select, insert, update on public.reviews, public.ai_summaries to service_role;
