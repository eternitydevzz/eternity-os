-- Personas nuevas (Cristian, 24 nov): las reglas solo aceptaban C, J y T. Ahora vale cualquier clave de una letra
-- mayúscula; quién existe de verdad lo dice la tabla perfiles (y las reglas por fila siguen usando mi_clave()).

-- Quita las reglas antiguas que nombran la lista fija, se llamen como se llamen
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tabla, c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid in ('public.perfiles'::regclass, 'public.tareas'::regclass, 'public.tarea_actividad'::regclass,
                         'public.mensajes'::regclass, 'public.claves'::regclass, 'public.conexiones'::regclass)
      and pg_get_constraintdef(c.oid) like '%''T''::text%'
  loop
    execute format('alter table %s drop constraint %I', r.tabla, r.conname);
  end loop;
end $$;

alter table public.perfiles add constraint perfiles_clave_letra check (clave ~ '^[A-Z]$');
alter table public.tareas add constraint tareas_responsables_letras
  check (cardinality(responsables) >= 1 and array_to_string(responsables, ',') ~ '^[A-Z](,[A-Z])*$');
alter table public.tarea_actividad add constraint tarea_actividad_autor_letra check (autor ~ '^[A-Z]$');
alter table public.mensajes add constraint mensajes_autor_letra check (autor ~ '^[A-Z]$');
alter table public.claves add constraint claves_quien_ve_letras
  check (cardinality(quien_ve) >= 1 and array_to_string(quien_ve, ',') ~ '^[A-Z](,[A-Z])*$');
alter table public.claves add constraint claves_actualizado_por_letra check (actualizado_por ~ '^[A-Z]$');
alter table public.conexiones add constraint conexiones_conectado_por_letra check (conectado_por ~ '^[A-Z]$');
