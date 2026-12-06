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

create table if not exists public.scrapbook_assets (
  id uuid primary key default gen_random_uuid(),
  slot_id text not null
    check (slot_id ~ '^(strip-[1-4]-shot-[1-4]|photobooth-shot-[1-4]|photobooth-strip)$'),
  asset_kind text not null
    check (asset_kind in ('photo', 'photobooth-shot', 'photobooth-strip', 'deleted')),
  object_path text,
  frame_style text not null default 'berry'
    check (frame_style in ('berry', 'cloud', 'teddy', 'lemon', 'frog', 'jelly', 'cherry', 'ocean')),
  caption text not null default '' check (char_length(caption) <= 80),
  updated_at timestamptz not null default now(),
  check (
    (asset_kind = 'deleted' and object_path is null)
    or (asset_kind <> 'deleted' and object_path like 'scrapbook/%')
  )
);

alter table public.scrapbook_assets enable row level security;
revoke all on public.scrapbook_assets from public, anon, authenticated;
grant select, insert on public.scrapbook_assets to anon;

drop policy if exists "public can read scrapbook assets" on public.scrapbook_assets;
drop policy if exists "public can add scrapbook assets" on public.scrapbook_assets;
drop policy if exists "public can update scrapbook assets" on public.scrapbook_assets;

create policy "public can read scrapbook assets"
  on public.scrapbook_assets for select
  to anon
  using (true);

create policy "public can add scrapbook assets"
  on public.scrapbook_assets for insert
  to anon
  with check (true);

create index if not exists scrapbook_assets_slot_updated_idx
  on public.scrapbook_assets (slot_id, updated_at desc);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('birthday-photos', 'birthday-photos', true, 5242880, array['image/jpeg']::text[])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can upload birthday photos" on storage.objects;

create policy "public can upload birthday photos"
  on storage.objects for insert
  to anon
  with check (
    bucket_id = 'birthday-photos'
    and (storage.foldername(name))[1] = 'scrapbook'
    and storage.extension(name) = 'jpg'
  );

notify pgrst, 'reload schema';

alter table public.scrapbook_assets
  add column if not exists taken_on date;

update public.scrapbook_assets
set taken_on = (updated_at at time zone 'Asia/Jakarta')::date
where taken_on is null;

alter table public.scrapbook_assets
  alter column taken_on set default (now() at time zone 'Asia/Jakarta')::date,
  alter column taken_on set not null;

notify pgrst, 'reload schema';
