-- Mi golf · Campos compartidos: quién puede cambiarlos y propuestas de cambio
-- Se ejecuta una vez en Supabase › SQL Editor › New query › Run. Se puede repetir sin problema.

-- 1. Cada campo del catálogo tiene dueña o dueño (quien lo añadió).
--    Los que ya existen pasan a ser de la administradora.
alter table public.migolf_catalog add column if not exists owner uuid default auth.uid();
update public.migolf_catalog
   set owner = (select user_id from public.migolf_profiles where is_admin order by created_at limit 1)
 where owner is null;

drop policy if exists "catalogo admin" on public.migolf_catalog;
drop policy if exists "catalogo alta" on public.migolf_catalog;
drop policy if exists "catalogo cambio" on public.migolf_catalog;
drop policy if exists "catalogo baja" on public.migolf_catalog;
-- Cualquier cuenta aprobada puede añadir un campo nuevo (queda a su nombre)
create policy "catalogo alta" on public.migolf_catalog
  for insert to authenticated
  with check (public.migolf_is_approved() and (owner = (select auth.uid()) or public.migolf_is_admin()));
-- Solo lo cambia o lo borra quien lo añadió, o la administradora
create policy "catalogo cambio" on public.migolf_catalog
  for update to authenticated
  using (owner = (select auth.uid()) or public.migolf_is_admin())
  with check (public.migolf_is_approved() and (owner = (select auth.uid()) or public.migolf_is_admin()));
create policy "catalogo baja" on public.migolf_catalog
  for delete to authenticated
  using (owner = (select auth.uid()) or public.migolf_is_admin());

-- 2. Propuestas de cambio y avisos sobre un campo
create table if not exists public.migolf_requests (
  id          uuid primary key default gen_random_uuid(),
  course_id   text not null,
  course_name text,
  user_id     uuid not null default auth.uid(),
  user_name   text,
  kind        text not null check (kind in ('cambio', 'aviso')),
  note        text check (char_length(note) <= 1000),
  data        jsonb,
  status      text not null default 'pendiente' check (status in ('pendiente', 'aceptada', 'rechazada')),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid
);
create index if not exists migolf_requests_course on public.migolf_requests (course_id);
alter table public.migolf_requests enable row level security;

drop policy if exists "propuesta alta" on public.migolf_requests;
create policy "propuesta alta" on public.migolf_requests
  for insert to authenticated
  with check (public.migolf_is_approved() and user_id = (select auth.uid()) and status = 'pendiente');
-- La ve quien la hizo, la dueña del campo y la administradora
drop policy if exists "propuesta lectura" on public.migolf_requests;
create policy "propuesta lectura" on public.migolf_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or public.migolf_is_admin()
         or exists (select 1 from public.migolf_catalog c where c.id = course_id and c.owner = (select auth.uid())));
-- La resuelve la dueña del campo o la administradora
drop policy if exists "propuesta resolver" on public.migolf_requests;
create policy "propuesta resolver" on public.migolf_requests
  for update to authenticated
  using (public.migolf_is_admin()
         or exists (select 1 from public.migolf_catalog c where c.id = course_id and c.owner = (select auth.uid())))
  with check (public.migolf_is_admin()
         or exists (select 1 from public.migolf_catalog c where c.id = course_id and c.owner = (select auth.uid())));
-- Quien la hizo puede retirarla mientras está pendiente
drop policy if exists "propuesta retirar" on public.migolf_requests;
create policy "propuesta retirar" on public.migolf_requests
  for delete to authenticated
  using (user_id = (select auth.uid()) and status = 'pendiente');

revoke all on public.migolf_requests from anon;
grant select, insert, update, delete on public.migolf_requests to authenticated;
