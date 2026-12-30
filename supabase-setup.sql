-- Run this SQL in Supabase Dashboard > SQL Editor.
-- This creates the blog table and access rules.
create table if not exists public.blogs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  content text not null,
  image_url text,
  published boolean not null default false,
  author_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.blogs enable row level security;

-- Everyone can read published posts only.
drop policy if exists "Public can read published blogs" on public.blogs;
create policy "Public can read published blogs"
on public.blogs for select
using (published = true or auth.uid() = author_id);

-- Signed-in authors can create, edit and delete their own posts.
drop policy if exists "Authors can insert own blogs" on public.blogs;
create policy "Authors can insert own blogs"
on public.blogs for insert to authenticated
with check (auth.uid() = author_id);

drop policy if exists "Authors can update own blogs" on public.blogs;
create policy "Authors can update own blogs"
on public.blogs for update to authenticated
using (auth.uid() = author_id)
with check (auth.uid() = author_id);

drop policy if exists "Authors can delete own blogs" on public.blogs;
create policy "Authors can delete own blogs"
on public.blogs for delete to authenticated
using (auth.uid() = author_id);

-- Create a PUBLIC storage bucket for blog images.
insert into storage.buckets (id, name, public)
values ('blog-images', 'blog-images', true)
on conflict (id) do nothing;

-- Public visitors can view images.
drop policy if exists "Public can view blog images" on storage.objects;
create policy "Public can view blog images"
on storage.objects for select
using (bucket_id = 'blog-images');

-- Logged-in users can upload images into their own folder (folder name = user id).
drop policy if exists "Authors can upload blog images" on storage.objects;
create policy "Authors can upload blog images"
on storage.objects for insert to authenticated
with check (bucket_id = 'blog-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Logged-in users can update/delete images in their own folder.
drop policy if exists "Authors can update own blog images" on storage.objects;
create policy "Authors can update own blog images"
on storage.objects for update to authenticated
using (bucket_id = 'blog-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Authors can delete own blog images" on storage.objects;
create policy "Authors can delete own blog images"
on storage.objects for delete to authenticated
using (bucket_id = 'blog-images' and (storage.foldername(name))[1] = auth.uid()::text);
