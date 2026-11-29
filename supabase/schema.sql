-- Conaltura Inventario MVP - Supabase/PostgreSQL
-- Ejecutar schema.sql, importar_acta_proyecto_a.sql y configurar_dependencias.sql en ese orden.
create extension if not exists pgcrypto;

create table if not exists public.proyectos (
  proyecto_id text primary key,
  nombre text not null,
  etapa text,
  origen_dato text
);
create table if not exists public.ubicaciones (
  agrupacion_id text primary key,
  proyecto_id text not null references public.proyectos(proyecto_id),
  tipo text,
  tipologia text,
  estado text,
  fecha_apertura date,
  fecha_cierre_prevista date,
  responsable_id text,
  nombre text
);
create table if not exists public.perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  rol text not null default 'vendedor' check (rol in ('administrador','coordinador','bodega','vendedor')),
  created_at timestamptz not null default now()
);
create table if not exists public.inventario (
  codigo text primary key,
  proyecto_id text references public.proyectos(proyecto_id),
  agrupacion_id text references public.ubicaciones(agrupacion_id),
  espacio text,
  elemento text not null,
  categoria text,
  cantidad integer not null default 1 check (cantidad >= 0),
  estado_fisico text,
  estado_gestion text,
  valor_unitario_cop numeric(14,2) not null default 0 check (valor_unitario_cop >= 0),
  valor_total_cop numeric(14,2) generated always as (cantidad * valor_unitario_cop) stored,
  fecha_compra date,
  proveedor text,
  reparaciones integer not null default 0,
  foto_url text,
  observaciones text,
  responsable_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.movimientos (
  mov_id text primary key,
  fecha date not null default current_date,
  codigo text references public.inventario(codigo),
  tipo text not null,
  origen text,
  destino text,
  registra_responsable_id text,
  motivo text,
  notificado_a text
);
create sequence if not exists public.movimiento_seq start 10000;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists inventario_touch_updated_at on public.inventario;
create trigger inventario_touch_updated_at before update on public.inventario
for each row execute function public.touch_updated_at();

create or replace function public.on_auth_user_created()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.perfiles(user_id,nombre,rol)
  values(new.id, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)), 'vendedor')
  on conflict(user_id) do nothing;
  return new;
end; $$;
drop trigger if exists auth_user_profile on auth.users;
create trigger auth_user_profile after insert on auth.users
for each row execute function public.on_auth_user_created();

-- Seguridad por rol: el rol se asigna desde perfiles por un administrador del proyecto,
-- nunca desde user_metadata editable por el usuario final.
create or replace function public.current_app_role()
returns text language sql stable security definer set search_path=public as $$
  select coalesce((select rol from public.perfiles where user_id=auth.uid()), 'vendedor');
$$;
revoke all on function public.current_app_role() from public;
grant execute on function public.current_app_role() to authenticated;

alter table public.proyectos enable row level security;
alter table public.ubicaciones enable row level security;
alter table public.perfiles enable row level security;
alter table public.inventario enable row level security;
alter table public.movimientos enable row level security;

drop policy if exists "authenticated read projects" on public.proyectos;
create policy "authenticated read projects" on public.proyectos for select to authenticated using (public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "authenticated read locations" on public.ubicaciones;
create policy "authenticated read locations" on public.ubicaciones for select to authenticated using (public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "users read own profile" on public.perfiles;
create policy "users read own profile" on public.perfiles for select to authenticated
using (user_id=auth.uid() or public.current_app_role()='administrador');
drop policy if exists "users update own profile" on public.perfiles;
create policy "users update own profile" on public.perfiles for update to authenticated
using (public.current_app_role()='administrador') with check (public.current_app_role()='administrador');

drop policy if exists "authenticated inventory access" on public.inventario;
drop policy if exists "inventory read authenticated" on public.inventario;
create policy "inventory read authenticated" on public.inventario for select to authenticated using (public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "inventory write warehouse admin" on public.inventario;
create policy "inventory write warehouse admin" on public.inventario for insert to authenticated
with check (public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "inventory update warehouse admin" on public.inventario;
create policy "inventory update warehouse admin" on public.inventario for update to authenticated
using (public.current_app_role() in ('administrador','coordinador','bodega'))
with check (public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "inventory delete admin coordinator" on public.inventario;
create policy "inventory delete admin coordinator" on public.inventario for delete to authenticated
using (public.current_app_role() in ('administrador','coordinador'));

drop policy if exists "authenticated movements access" on public.movimientos;
drop policy if exists "movements read authenticated" on public.movimientos;
create policy "movements read authenticated" on public.movimientos for select to authenticated using (public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "movements insert authenticated" on public.movimientos;
create policy "movements insert authenticated" on public.movimientos for insert to authenticated
with check (public.current_app_role() in ('administrador','coordinador','bodega','vendedor'));
drop policy if exists "movements update admin coordinator" on public.movimientos;
create policy "movements update admin coordinator" on public.movimientos for update to authenticated
using (public.current_app_role() in ('administrador','coordinador'))
with check (public.current_app_role() in ('administrador','coordinador'));
drop policy if exists "movements delete admin coordinator" on public.movimientos;
create policy "movements delete admin coordinator" on public.movimientos for delete to authenticated
using (public.current_app_role() in ('administrador','coordinador'));

-- Traslado MVP: cambia ubicación y registra el movimiento en una sola transacción.
create or replace function public.registrar_traslado(p_codigo text,p_destino text,p_responsable text,p_motivo text)
returns text language plpgsql security invoker as $$
declare v_origen text; v_estado text; v_mov text;
begin
  if public.current_app_role() not in ('administrador','coordinador','bodega') then
    raise exception 'Rol sin permiso para registrar traslados';
  end if;
  select agrupacion_id, estado_gestion into v_origen,v_estado
  from public.inventario where codigo=p_codigo for update;
  if not found then raise exception 'No existe el código %',p_codigo; end if;
  if v_estado='De baja' then raise exception 'El artículo está dado de baja'; end if;
  if v_estado='En tránsito' then raise exception 'El artículo ya está en tránsito'; end if;
  if v_origen=p_destino then raise exception 'El artículo ya está en esa ubicación'; end if;
  if not exists(select 1 from public.ubicaciones where agrupacion_id=p_destino) then raise exception 'Destino inválido'; end if;
  update public.inventario set agrupacion_id=p_destino,
    estado_gestion=case when p_destino='AGR-BOD' then 'En bodega' else 'Asignado' end
  where codigo=p_codigo;
  v_mov := 'M' || lpad(nextval('public.movimiento_seq')::text,6,'0');
  insert into public.movimientos(mov_id,fecha,codigo,tipo,origen,destino,registra_responsable_id,motivo)
  values(v_mov,current_date,p_codigo,'Traslado',v_origen,p_destino,p_responsable,p_motivo);
  return v_mov;
end; $$;

-- Bucket privado para fotografías de inventario.
insert into storage.buckets(id,name,public) values('inventory-photos','inventory-photos',false)
on conflict(id) do nothing;
drop policy if exists "authenticated read inventory photos" on storage.objects;
create policy "authenticated read inventory photos" on storage.objects for select to authenticated using (bucket_id='inventory-photos');
drop policy if exists "authenticated upload inventory photos" on storage.objects;
create policy "authenticated upload inventory photos" on storage.objects for insert to authenticated
with check (bucket_id='inventory-photos' and public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "authenticated update inventory photos" on storage.objects;
create policy "authenticated update inventory photos" on storage.objects for update to authenticated
using (bucket_id='inventory-photos' and public.current_app_role() in ('administrador','coordinador','bodega'))
with check (bucket_id='inventory-photos' and public.current_app_role() in ('administrador','coordinador','bodega'));
drop policy if exists "authenticated delete inventory photos" on storage.objects;
create policy "authenticated delete inventory photos" on storage.objects for delete to authenticated
using (bucket_id='inventory-photos' and public.current_app_role() in ('administrador','coordinador'));
