-- CONALTURA: permisos por dependencia/agrupación. Ejecutar DESPUÉS de schema.sql y de crear las cuentas Auth.
-- La asignación se hace por user_id UUID; no se confía en datos editables del navegador.
create table if not exists public.perfil_ubicaciones (
  user_id uuid not null references public.perfiles(user_id) on delete cascade,
  agrupacion_id text not null references public.ubicaciones(agrupacion_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, agrupacion_id)
);
alter table public.perfil_ubicaciones enable row level security;
drop policy if exists "profile location assignments read" on public.perfil_ubicaciones;
create policy "profile location assignments read" on public.perfil_ubicaciones for select to authenticated
using (user_id=auth.uid() or public.current_app_role()='administrador');

create or replace function public.can_access_group(p_agrupacion_id text)
returns boolean language sql stable security definer set search_path=public as $$
  select case
    when auth.uid() is null then false
    when public.current_app_role() in ('administrador','coordinador','bodega') then true
    else exists(select 1 from public.perfil_ubicaciones pu where pu.user_id=auth.uid() and pu.agrupacion_id=p_agrupacion_id)
  end;
$$;
revoke all on function public.can_access_group(text) from public;
grant execute on function public.can_access_group(text) to authenticated;

-- Quitar las políticas amplias anteriores y reemplazarlas por alcance de dependencia.
drop policy if exists "authenticated read projects" on public.proyectos;
drop policy if exists "authenticated read locations" on public.ubicaciones;
drop policy if exists "inventory read authenticated" on public.inventario;
drop policy if exists "inventory write warehouse admin" on public.inventario;
drop policy if exists "inventory update warehouse admin" on public.inventario;
drop policy if exists "inventory delete admin coordinator" on public.inventario;
drop policy if exists "movements read authenticated" on public.movimientos;
drop policy if exists "movements insert authenticated" on public.movimientos;
drop policy if exists "movements update admin coordinator" on public.movimientos;
drop policy if exists "movements delete admin coordinator" on public.movimientos;

create policy "projects read assigned scope" on public.proyectos for select to authenticated
using (public.current_app_role() in ('administrador','coordinador','bodega') or exists(select 1 from public.ubicaciones u where u.proyecto_id=proyectos.proyecto_id and public.can_access_group(u.agrupacion_id)));
create policy "locations read assigned scope" on public.ubicaciones for select to authenticated
using (public.can_access_group(agrupacion_id));
create policy "inventory read assigned scope" on public.inventario for select to authenticated
using (public.can_access_group(agrupacion_id));
create policy "inventory insert warehouse admin" on public.inventario for insert to authenticated
with check (public.current_app_role() in ('administrador','coordinador','bodega') and public.can_access_group(agrupacion_id));
create policy "inventory update warehouse admin" on public.inventario for update to authenticated
using (public.current_app_role() in ('administrador','coordinador','bodega') and public.can_access_group(agrupacion_id))
with check (public.current_app_role() in ('administrador','coordinador','bodega') and public.can_access_group(agrupacion_id));
create policy "inventory delete admin coordinator" on public.inventario for delete to authenticated
using (public.current_app_role() in ('administrador','coordinador') and public.can_access_group(agrupacion_id));
create policy "movements read assigned scope" on public.movimientos for select to authenticated
using (public.current_app_role() in ('administrador','coordinador','bodega') or public.can_access_group(origen) or public.can_access_group(destino));
create policy "movements insert operational roles" on public.movimientos for insert to authenticated
with check (public.current_app_role() in ('administrador','coordinador','bodega') and (public.can_access_group(origen) or public.can_access_group(destino)));
create policy "movements update admin coordinator" on public.movimientos for update to authenticated
using (public.current_app_role() in ('administrador','coordinador')) with check (public.current_app_role() in ('administrador','coordinador'));
create policy "movements delete admin coordinator" on public.movimientos for delete to authenticated
using (public.current_app_role() in ('administrador','coordinador'));

-- GRANT SQL: RLS continúa siendo la barrera efectiva de filas.
grant select on public.proyectos, public.ubicaciones, public.perfiles, public.perfil_ubicaciones, public.inventario, public.movimientos to authenticated;
grant insert, update, delete on public.inventario to authenticated;
grant insert, update, delete on public.movimientos to authenticated;

-- Asignaciones acordadas: vendedor Norte y Sur a su agrupación; coordinación y bodega globales.
update public.perfiles p set nombre='Administrador académico', rol='administrador' from auth.users u where p.user_id=u.id and u.email='admin.conaltura@example.com';
update public.perfiles p set nombre='Coordinación de inventario', rol='coordinador' from auth.users u where p.user_id=u.id and u.email='coord.inventario@example.com';
update public.perfiles p set nombre='Bodega', rol='bodega' from auth.users u where p.user_id=u.id and u.email='bodega.conaltura@example.com';
update public.perfiles p set nombre='Vendedor Norte', rol='vendedor' from auth.users u where p.user_id=u.id and u.email='vendedor.norte@example.com';
update public.perfiles p set nombre='Vendedor Sur', rol='vendedor' from auth.users u where p.user_id=u.id and u.email='vendedor.sur@example.com';

delete from public.perfil_ubicaciones pu using public.perfiles p where pu.user_id=p.user_id and p.rol='vendedor';
insert into public.perfil_ubicaciones(user_id, agrupacion_id)
select p.user_id, 'DEMO-N-SV' from public.perfiles p join auth.users u on u.id=p.user_id where u.email='vendedor.norte@example.com'
on conflict do nothing;
insert into public.perfil_ubicaciones(user_id, agrupacion_id)
select p.user_id, 'DEMO-S-SV' from public.perfiles p join auth.users u on u.id=p.user_id where u.email='vendedor.sur@example.com'
on conflict do nothing;

-- Verificación: vendedores deben quedar con una sola agrupación cada uno.
select u.email,p.nombre,p.rol,coalesce(array_agg(pu.agrupacion_id) filter (where pu.agrupacion_id is not null), '{}') as agrupaciones
from public.perfiles p join auth.users u on u.id=p.user_id left join public.perfil_ubicaciones pu on pu.user_id=p.user_id
group by u.email,p.nombre,p.rol order by p.rol,u.email;
