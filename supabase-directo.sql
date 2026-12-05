-- =====================================================================
-- Mi golf: seguimiento en directo (para que tu padre y Jaime vean tu vuelta)
-- Pégalo entero en Supabase → SQL Editor → New query → Run.
-- No borra nada: solo añade una tabla nueva y una función para leerla.
-- =====================================================================

-- Una fila por enlace de seguimiento. Solo tú (con tu cuenta) puedes crearla, cambiarla o borrarla.
create table if not exists public.migolf_live (
  code       text primary key check (code ~ '^[A-Za-z0-9_-]{20,64}$'),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 200000),
  updated_at timestamptz not null default now()
);
alter table public.migolf_live enable row level security;
drop policy if exists "migolf_live solo la duena" on public.migolf_live;
create policy "migolf_live solo la duena" on public.migolf_live
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.migolf_live from anon;
grant select, insert, update, delete on public.migolf_live to authenticated;

-- Quien tiene el enlace (con su código secreto) puede leer esa vuelta, y nada más.
create or replace function public.migolf_live_get(p_code text)
returns jsonb language sql stable security definer
set search_path = public as $$
  select jsonb_build_object('data', l.data, 'updated_at', l.updated_at)
  from public.migolf_live l
  where p_code ~ '^[A-Za-z0-9_-]{20,64}$' and l.code = p_code;
$$;
revoke all on function public.migolf_live_get(text) from public;
grant execute on function public.migolf_live_get(text) to anon, authenticated;
