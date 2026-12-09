-- BijliHisab Supabase Database Schema
-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note text not null default 'Meter Reading',
  start_date date not null,
  end_date date not null,
  start_reading numeric(10, 1) not null,
  end_reading numeric(10, 1) not null,
  units numeric(10, 1) not null,
  watt_hours integer not null,
  mode text not null default 'cspdcl',
  flat_rate numeric(8, 2),
  total_amount numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

alter table public.bills enable row level security;

create policy "Users can view their own bills"
  on public.bills for select
  using (auth.uid() = user_id);

create policy "Users can insert their own bills"
  on public.bills for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own bills"
  on public.bills for update
  using (auth.uid() = user_id);

create policy "Users can delete their own bills"
  on public.bills for delete
  using (auth.uid() = user_id);

create index if not exists bills_user_created_idx
  on public.bills (user_id, created_at desc);
