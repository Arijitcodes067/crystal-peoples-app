create extension if not exists pgcrypto;

create table if not exists employees (
  id          uuid primary key default gen_random_uuid(),
  username    text unique not null,
  full_name   text not null,
  role        text not null check (role in ('manager', 'employee')),
  title       text,
  department  text,
  created_at  timestamptz not null default now()
);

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

create table if not exists ai_summaries (
  employee_id  uuid primary key references employees(id) on delete cascade,
  signature    text not null,
  payload      jsonb not null,
  created_at   timestamptz not null default now()
);

alter table employees    enable row level security;
alter table reviews      enable row level security;
alter table ai_summaries enable row level security;

grant select on public.employees to service_role;
grant select, insert, update on public.reviews, public.ai_summaries to service_role;
