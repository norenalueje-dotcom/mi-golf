-- Mi golf · Libros de campo compartidos (fotos por hoyo en el almacén «guias»)
-- Se ejecuta una vez en Supabase › SQL Editor › New query › Run. Se puede repetir sin problema.

-- 1. Un libro = un campo + las fotos de cada hoyo
create table if not exists public.migolf_books (
  id         text primary key check (id ~ '^b-[a-z0-9]{6,40}$'),
  course_id  text not null,
  name       text not null check (char_length(name) between 1 and 80),
  owner      uuid not null default auth.uid(),
  owner_name text,
  pages      jsonb not null default '{}'::jsonb check (jsonb_typeof(pages) = 'object'),
  meta       jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists migolf_books_course on public.migolf_books (course_id);
alter table public.migolf_books enable row level security;

-- Los ven todas las cuentas aprobadas
drop policy if exists "libros lectura" on public.migolf_books;
create policy "libros lectura" on public.migolf_books
  for select to authenticated using (public.migolf_is_approved());
-- Cualquier cuenta aprobada sube libros (quedan a su nombre)
drop policy if exists "libros alta" on public.migolf_books;
create policy "libros alta" on public.migolf_books
  for insert to authenticated
  with check (public.migolf_is_approved() and owner = (select auth.uid()));
-- Solo los cambia o borra quien los subió, o la administradora
drop policy if exists "libros cambio" on public.migolf_books;
create policy "libros cambio" on public.migolf_books
  for update to authenticated
  using (owner = (select auth.uid()) or public.migolf_is_admin())
  with check (owner = (select auth.uid()) or public.migolf_is_admin());
drop policy if exists "libros baja" on public.migolf_books;
create policy "libros baja" on public.migolf_books
  for delete to authenticated
  using (owner = (select auth.uid()) or public.migolf_is_admin());
revoke all on public.migolf_books from anon;
grant select, insert, update, delete on public.migolf_books to authenticated;

-- 2. Fotos de los libros en el almacén «guias»: cada libro en su carpeta b-…
--    Subir: cualquier cuenta aprobada, solo dentro de una carpeta de libro.
drop policy if exists "guias subir libro" on storage.objects;
create policy "guias subir libro" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'guias' and public.migolf_is_approved() and name ~ '^b-[a-z0-9]{6,40}/[a-z0-9-]+\.jpg$');
--    Borrar: quien subió ese libro o la administradora (y fotos sueltas de una subida que no terminó)
drop policy if exists "guias borrar libro" on storage.objects;
create policy "guias borrar libro" on storage.objects
  for delete to authenticated
  using (bucket_id = 'guias' and name ~ '^b-' and (
    public.migolf_is_admin()
    or exists (select 1 from public.migolf_books b where b.id = split_part(name, '/', 1) and b.owner = (select auth.uid()))
    or not exists (select 1 from public.migolf_books b where b.id = split_part(name, '/', 1))));
