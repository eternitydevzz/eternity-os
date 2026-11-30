-- Orden a mano de las tareas dentro de un día del calendario del departamento (Cristian, 29 nov 2026).
-- Aparte de `orden` (el del tablero) para que ordenar el calendario no desordene el tablero. Vacío = orden natural.
alter table public.tareas add column orden_dia double precision;
