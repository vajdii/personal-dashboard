-- Private single-user planner schema.
-- Run in Supabase SQL Editor. Replace the email allow-list below with your login email.
create extension if not exists pgcrypto;

create table if not exists public.planner_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  due_date date not null,
  category text not null default 'school' check (category in ('school','personal')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  session_date date not null,
  kind text not null check (kind in ('strength','cardio')),
  duration_minutes integer,
  distance_km numeric(8,2),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.planner_tasks enable row level security;
alter table public.training_sessions enable row level security;

drop policy if exists "Users manage own tasks" on public.planner_tasks;
create policy "Users manage own tasks" on public.planner_tasks
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own training" on public.training_sessions;
create policy "Users manage own training" on public.training_sessions
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists planner_tasks_user_date_idx on public.planner_tasks(user_id, due_date);
create index if not exists training_sessions_user_date_idx on public.training_sessions(user_id, session_date desc);

-- Optional hardening for a truly single-user app:
-- In Supabase Dashboard > Authentication > Providers > Email, disable sign-ups
-- after creating your own account. Only your account should be created by an admin.
