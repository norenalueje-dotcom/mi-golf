-- =====================================================================
-- Mi golf: varias personas con su propia cuenta, aprobadas por ti
-- Pégalo entero en Supabase → SQL Editor → New query → Run.
-- No borra datos. Tú (la cuenta que ya tiene vueltas) quedas como administradora.
-- =====================================================================

-- 1. Perfiles: cada cuenta nueva entra como «pendiente» hasta que la apruebas
create table if not exists public.migolf_profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  name       text,
  status     text not null default 'pending' check (status in ('pending','approved','blocked')),
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.migolf_profiles enable row level security;

create or replace function public.migolf_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.migolf_profiles where user_id = auth.uid()), false);
$$;
create or replace function public.migolf_is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin or status = 'approved' from public.migolf_profiles where user_id = auth.uid()), false);
$$;
revoke all on function public.migolf_is_admin() from public;
revoke all on function public.migolf_is_approved() from public;
grant execute on function public.migolf_is_admin() to authenticated;
grant execute on function public.migolf_is_approved() to authenticated;

drop policy if exists "perfil propio o admin" on public.migolf_profiles;
create policy "perfil propio o admin" on public.migolf_profiles
  for select to authenticated using (user_id = (select auth.uid()) or public.migolf_is_admin());
revoke all on public.migolf_profiles from anon;
grant select on public.migolf_profiles to authenticated;

-- Al registrarse alguien, se crea su perfil pendiente
create or replace function public.migolf_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.migolf_profiles (user_id, email, name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data->>'name', ''), 60))
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists migolf_on_new_user on auth.users;
create trigger migolf_on_new_user after insert on auth.users
  for each row execute function public.migolf_new_user();

-- Tú: la cuenta que ya tiene datos queda aprobada y como administradora
insert into public.migolf_profiles (user_id, email, status, is_admin)
select u.id, u.email, 'approved', true from auth.users u
where exists (select 1 from public.migolf_docs d where d.user_id = u.id)
on conflict (user_id) do update set status = 'approved', is_admin = true;

-- Aprobar, dejar pendiente o bloquear (solo la administradora)
create or replace function public.migolf_set_status(p_user uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.migolf_is_admin() then raise exception 'Solo la administradora puede hacerlo'; end if;
  if p_status not in ('pending','approved','blocked') then raise exception 'Estado no válido'; end if;
  update public.migolf_profiles set status = p_status where user_id = p_user and not is_admin;
end $$;
revoke all on function public.migolf_set_status(uuid, text) from public;
grant execute on function public.migolf_set_status(uuid, text) to authenticated;

-- 2. Datos de cada cuenta: solo con la cuenta aprobada; la administradora puede leerlos todos
drop policy if exists "migolf solo la duena" on public.migolf_docs;
drop policy if exists "migolf propios" on public.migolf_docs;
create policy "migolf propios" on public.migolf_docs
  for all to authenticated
  using (user_id = (select auth.uid()) and public.migolf_is_approved())
  with check (user_id = (select auth.uid()) and public.migolf_is_approved());
drop policy if exists "migolf admin lee" on public.migolf_docs;
create policy "migolf admin lee" on public.migolf_docs
  for select to authenticated using (public.migolf_is_admin());

-- 3. Catálogo común de campos (barras, greens marcados, salidas): lo ven todas las cuentas aprobadas; lo mantienes tú
create table if not exists public.migolf_catalog (
  id         text primary key,
  data       jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.migolf_catalog enable row level security;
drop policy if exists "catalogo lectura" on public.migolf_catalog;
create policy "catalogo lectura" on public.migolf_catalog
  for select to authenticated using (public.migolf_is_approved());
drop policy if exists "catalogo admin" on public.migolf_catalog;
create policy "catalogo admin" on public.migolf_catalog
  for all to authenticated using (public.migolf_is_admin()) with check (public.migolf_is_admin());
revoke all on public.migolf_catalog from anon;
grant select, insert, update, delete on public.migolf_catalog to authenticated;

-- 4. Guías de los libros de campo (fotos): las ven todas las cuentas aprobadas
drop policy if exists "guias lectura con cuenta" on storage.objects;
create policy "guias lectura con cuenta" on storage.objects
  for select to authenticated using (bucket_id = 'guias' and public.migolf_is_approved());

-- 5. Seguimiento en directo (si ya lo tienes preparado): solo cuentas aprobadas pueden publicar
do $$ begin
  if to_regclass('public.migolf_live') is not null then
    execute 'drop policy if exists "migolf_live solo la duena" on public.migolf_live';
    execute 'create policy "migolf_live solo la duena" on public.migolf_live for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.migolf_is_approved())';
  end if;
end $$;
