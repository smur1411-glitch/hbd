-- Run this in the Supabase SQL Editor.
-- The public website can submit wishes without signing in.
-- Only the Supabase project owner can read them in the Supabase dashboard.

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  item text not null check (char_length(btrim(item)) between 1 and 120),
  note text check (char_length(note) <= 500),
  link text check (char_length(link) <= 500),
  priority text not null default 'pengen-banget'
    check (priority in ('pengen-banget', 'boleh-kapan-kapan', 'rahasia-dulu')),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.wishlists enable row level security;

drop policy if exists "public can submit wishes" on public.wishlists;
drop policy if exists "wishlist members can read wishes" on public.wishlists;
drop policy if exists "wishlist members can add wishes" on public.wishlists;
drop policy if exists "wishlist members can update wishes" on public.wishlists;
drop policy if exists "wishlist members can delete wishes" on public.wishlists;

revoke all on public.wishlists from public, anon, authenticated;
grant insert on public.wishlists to anon;

create policy "public can submit wishes"
  on public.wishlists for insert
  to anon
  with check (true);
