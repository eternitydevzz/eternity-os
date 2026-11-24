-- Claves del MCP (Cristian, 24 nov): una por administrador, para que Claude trabaje en la app a su nombre.
-- Solo se guarda el resumen SHA-256 de la clave (la clave en claro se enseña una vez al generarla).
-- Sin reglas por fila: desde el navegador no se lee ni se escribe; solo el servidor con la clave secreta.
create table public.claves_mcp (
  perfil_id uuid primary key references public.perfiles (id) on delete cascade,
  resumen text not null unique,
  creada_en timestamptz not null default now(),
  usada_en timestamptz
);
alter table public.claves_mcp enable row level security;
