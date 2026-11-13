-- Eternity OS · única migración (data-model.md). Después de la Tarea 1 nadie crea otra.
-- «Del equipo» = usuario con sesión Y con fila en `perfiles` (los perfiles solo los crea scripts/sembrar.mjs
-- con la clave secreta): así, aunque alguien se registrara por su cuenta en Supabase, no vería nada.

-- ============================================================ perfiles y ayudas
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  clave text not null unique check (clave in ('C', 'J', 'T')),
  nombre text not null,
  rol text not null default '',
  foto_url text,
  es_admin boolean not null default false
);

create function public.es_del_equipo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = auth.uid());
$$;

create function public.mi_clave() returns text
language sql stable security definer set search_path = '' as $$
  select clave from public.perfiles where id = auth.uid();
$$;

create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select es_admin from public.perfiles where id = auth.uid()), false);
$$;

alter table public.perfiles enable row level security;
create policy "perfiles: leen los 3" on public.perfiles for select to authenticated using (public.es_del_equipo());
create policy "perfiles: cada uno la suya" on public.perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- clave y es_admin no se cambian desde el navegador
revoke insert, update, delete on public.perfiles from anon, authenticated;
grant update (nombre, rol, foto_url) on public.perfiles to authenticated;

-- ============================================================ disparadores comunes
create function public.poner_actualizado_en() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- ============================================================ elementos (todo lo de poco volumen)
create table public.elementos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('subareas', 'sop', 'documento', 'carpeta', 'evento', 'lanzamiento', 'pieza', 'check_lanzamiento',
    'daily', 'config_dailys', 'nota_personal', 'foco', 'mision', 'aviso', 'aviso_visto', 'landing', 'sistema',
    'carpeta_recurso', 'cabecera_metricas', 'meta_semana')),
  datos jsonb not null default '{}'::jsonb,
  propietario uuid references public.perfiles (id) on delete cascade,
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  actualizado_en timestamptz not null default now()
);
create index elementos_tipo on public.elementos (tipo);
create trigger elementos_actualizado_en before update on public.elementos for each row execute function public.poner_actualizado_en();

alter table public.elementos enable row level security;
create policy "elementos: leer" on public.elementos for select to authenticated
  using (public.es_del_equipo() and (propietario is null or propietario = auth.uid()));
create policy "elementos: crear" on public.elementos for insert to authenticated
  with check (public.es_del_equipo() and (propietario is null or propietario = auth.uid())
    and (tipo not in ('aviso', 'cabecera_metricas', 'meta_semana') or public.es_admin()));
create policy "elementos: cambiar" on public.elementos for update to authenticated
  using (public.es_del_equipo() and (propietario is null or propietario = auth.uid())
    and (tipo not in ('aviso', 'cabecera_metricas', 'meta_semana') or public.es_admin()))
  with check (public.es_del_equipo() and (propietario is null or propietario = auth.uid())
    and (tipo not in ('aviso', 'cabecera_metricas', 'meta_semana') or public.es_admin()));
create policy "elementos: borrar" on public.elementos for delete to authenticated
  using (public.es_del_equipo() and (propietario is null or propietario = auth.uid())
    and (tipo not in ('aviso', 'cabecera_metricas', 'meta_semana') or public.es_admin()));

-- Cambia solo los campos de `datos` que llegan (dos personas cambiando campos distintos no se pisan).
-- Con los permisos de quien llama (las reglas de arriba se aplican igual).
create function public.cambiar_datos(p_id uuid, p_cambios jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.elementos set datos = datos || p_cambios where id = p_id;
  if not found then raise exception 'No se pudo guardar: no existe o no tienes permiso'; end if;
end;
$$;

-- ============================================================ tareas
create table public.tareas (
  id text primary key,
  titulo text not null check (length(trim(titulo)) > 0),
  departamento text not null check (departamento in ('mk', 've', 'de', 'fu')),
  subarea text not null default '',
  responsables text[] not null check (cardinality(responsables) >= 1 and responsables <@ array['C', 'J', 'T']),
  prioridad smallint not null default 2 check (prioridad between 1 and 3),
  fecha date,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'curso', 'hecho')),
  descripcion text not null default '',
  bloqueo text not null default '',
  repeticion text not null default '',
  lanzamiento_id uuid references public.elementos (id) on delete set null,
  subtareas jsonb not null default '[]'::jsonb,
  adjuntos jsonb not null default '[]'::jsonb,
  hecho_en timestamptz,
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create trigger tareas_actualizado_en before update on public.tareas for each row execute function public.poner_actualizado_en();

-- hecho_en: se pone al pasar a «hecho» y se quita al salir (de aquí sale la métrica «Tareas cerradas»)
create function public.poner_hecho_en() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.estado = 'hecho' and (tg_op = 'INSERT' or old.estado is distinct from 'hecho') then new.hecho_en := now();
  elsif new.estado <> 'hecho' then new.hecho_en := null;
  end if;
  return new;
end;
$$;
create trigger tareas_hecho_en before insert or update of estado on public.tareas for each row execute function public.poner_hecho_en();

alter table public.tareas enable row level security;
create policy "tareas: leen los 3" on public.tareas for select to authenticated using (public.es_del_equipo());
create policy "tareas: crean los 3" on public.tareas for insert to authenticated with check (public.es_del_equipo());
create policy "tareas: cambian los 3" on public.tareas for update to authenticated using (public.es_del_equipo()) with check (public.es_del_equipo());
create policy "tareas: borran los 3" on public.tareas for delete to authenticated using (public.es_del_equipo());

-- Crea una tarea con el siguiente código de su departamento (M19, V10…), sin choques si dos crean a la vez
create function public.crear_tarea(t jsonb) returns public.tareas
language plpgsql security invoker set search_path = '' as $$
declare
  letra text := case t ->> 'departamento' when 'mk' then 'M' when 've' then 'V' when 'de' then 'D' when 'fu' then 'F' end;
  numero int;
  fila public.tareas;
begin
  if letra is null then raise exception 'Departamento no válido'; end if;
  perform pg_advisory_xact_lock(hashtext('crear_tarea_' || letra));
  select coalesce(max(substring(id from 2)::int), 0) + 1 into numero from public.tareas where id ~ ('^' || letra || '[0-9]+$');
  fila := jsonb_populate_record(null::public.tareas, t || jsonb_build_object('id', letra || numero));
  insert into public.tareas (id, titulo, departamento, subarea, responsables, prioridad, fecha, estado, descripcion, bloqueo,
    repeticion, lanzamiento_id, subtareas, adjuntos)
  values (fila.id, fila.titulo, fila.departamento, coalesce(fila.subarea, ''), fila.responsables, coalesce(fila.prioridad, 2), fila.fecha,
    coalesce(fila.estado, 'pendiente'), coalesce(fila.descripcion, ''), coalesce(fila.bloqueo, ''), coalesce(fila.repeticion, ''),
    fila.lanzamiento_id, coalesce(fila.subtareas, '[]'::jsonb), coalesce(fila.adjuntos, '[]'::jsonb))
  returning * into fila;
  return fila;
end;
$$;

-- ============================================================ actividad de tareas
create table public.tarea_actividad (
  id uuid primary key default gen_random_uuid(),
  tarea_id text not null references public.tareas (id) on delete cascade,
  autor text not null check (autor in ('C', 'J', 'T')),
  tipo text not null check (tipo in ('comentario', 'registro')),
  texto text not null check (length(texto) <= 4000),
  creado_en timestamptz not null default now()
);
create index tarea_actividad_tarea on public.tarea_actividad (tarea_id);
alter table public.tarea_actividad enable row level security;
create policy "actividad: leen los 3" on public.tarea_actividad for select to authenticated using (public.es_del_equipo());
create policy "actividad: añaden los 3, como sí mismos" on public.tarea_actividad for insert to authenticated
  with check (public.es_del_equipo() and autor = public.mi_clave());

-- ============================================================ chat
create table public.mensajes (
  id uuid primary key default gen_random_uuid(),
  canal text not null check (canal in ('general', 'mk', 've', 'de', 'fu', 'lanz') or canal in ('dm:C-J', 'dm:C-T', 'dm:J-T')),
  autor text not null check (autor in ('C', 'J', 'T')),
  texto text not null check (length(trim(texto)) > 0 and length(texto) <= 4000),
  responde_a uuid references public.mensajes (id),
  reacciones jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);
create index mensajes_canal on public.mensajes (canal, creado_en);

-- Un canal se ve si es de todos o si es un directo con mi clave en el nombre
create function public.veo_canal(canal text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.es_del_equipo() and (canal not like 'dm:%' or public.mi_clave() = any (string_to_array(substring(canal from 4), '-')));
$$;

alter table public.mensajes enable row level security;
create policy "mensajes: leer" on public.mensajes for select to authenticated using (public.veo_canal(canal));
create policy "mensajes: escribir como yo" on public.mensajes for insert to authenticated
  with check (public.veo_canal(canal) and autor = public.mi_clave());
-- Solo se cambian las reacciones; nadie borra
create policy "mensajes: reaccionar" on public.mensajes for update to authenticated using (public.veo_canal(canal)) with check (public.veo_canal(canal));
revoke update, delete on public.mensajes from anon, authenticated;
grant update (reacciones) on public.mensajes to authenticated;

create table public.lecturas (
  persona uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  canal text not null,
  leido_hasta timestamptz not null default now(),
  primary key (persona, canal)
);
alter table public.lecturas enable row level security;
create policy "lecturas: las mías" on public.lecturas for all to authenticated using (persona = auth.uid()) with check (persona = auth.uid());

-- ============================================================ contraseñas guardadas y conexiones (solo el servidor)
create table public.claves (
  id uuid primary key default gen_random_uuid(),
  servicio text not null,
  usuario text not null default '',
  secreto_cifrado text not null check (secreto_cifrado like 'v1:%'),
  quien_ve text[] not null check (cardinality(quien_ve) >= 1 and quien_ve <@ array['C', 'J', 'T']),
  actualizado_en timestamptz not null default now(),
  actualizado_por text check (actualizado_por in ('C', 'J', 'T'))
);
create trigger claves_actualizado_en before update on public.claves for each row execute function public.poner_actualizado_en();
alter table public.claves enable row level security; -- sin reglas: desde el navegador no se lee ni se escribe nada

create table public.conexiones (
  clave text primary key check (clave in ('dash', 'meta', 'claude', 'gpt')),
  via text check (via in ('windsor', 'token')),
  secreto_cifrado text check (secreto_cifrado like 'v1:%'),
  conectado_por text check (conectado_por in ('C', 'J', 'T')),
  conectado_en timestamptz,
  ultimo_ok timestamptz,
  ultimo_error text
);
alter table public.conexiones enable row level security; -- sin reglas: solo el servidor, y solo para el administrador

-- ============================================================ métricas
create table public.metricas_dia (
  clave text not null,
  fecha date not null,
  valor numeric not null,
  fuente text not null check (fuente in ('dash', 'meta', 'app', 'manual')),
  primary key (clave, fecha)
);
alter table public.metricas_dia enable row level security;
create policy "métricas: leen los 3" on public.metricas_dia for select to authenticated using (public.es_del_equipo());
-- escribe solo el servidor (clave secreta)

-- ============================================================ notificaciones
create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  para uuid not null references public.perfiles (id) on delete cascade,
  icono text not null default 'bell',
  tono text not null default 'neutro',
  titulo text not null,
  detalle text not null default '',
  enlace text not null default '',
  leida boolean not null default false,
  creado_en timestamptz not null default now()
);
create index notificaciones_para on public.notificaciones (para, creado_en desc);
alter table public.notificaciones enable row level security;
create policy "notificaciones: las mías" on public.notificaciones for select to authenticated using (para = auth.uid());
create policy "notificaciones: marcar las mías" on public.notificaciones for update to authenticated using (para = auth.uid()) with check (para = auth.uid());
create policy "notificaciones: cualquiera de los 3 crea para otro" on public.notificaciones for insert to authenticated
  with check (public.es_del_equipo() and exists (select 1 from public.perfiles p where p.id = para));
revoke update, delete on public.notificaciones from anon, authenticated;
grant update (leida) on public.notificaciones to authenticated;

-- ============================================================ archivos (cajón privado, 10 MB)
insert into storage.buckets (id, name, public, file_size_limit) values ('archivos', 'archivos', false, 10485760)
on conflict (id) do nothing;

create policy "archivos: leen los 3" on storage.objects for select to authenticated
  using (bucket_id = 'archivos' and public.es_del_equipo());
create policy "archivos: subir mi foto o adjuntos" on storage.objects for insert to authenticated
  with check (bucket_id = 'archivos' and public.es_del_equipo()
    and (name like 'adjuntos/%' or name like 'fotos/' || auth.uid()::text || '%'));
create policy "archivos: cambiar mi foto o adjuntos" on storage.objects for update to authenticated
  using (bucket_id = 'archivos' and public.es_del_equipo() and (name like 'adjuntos/%' or name like 'fotos/' || auth.uid()::text || '%'));
create policy "archivos: borrar mi foto o adjuntos" on storage.objects for delete to authenticated
  using (bucket_id = 'archivos' and public.es_del_equipo() and (name like 'adjuntos/%' or name like 'fotos/' || auth.uid()::text || '%'));

-- ============================================================ cambios en vivo
alter publication supabase_realtime add table public.tareas, public.tarea_actividad, public.mensajes, public.elementos, public.notificaciones;
