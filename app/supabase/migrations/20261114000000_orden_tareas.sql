-- Orden a mano de las tarjetas dentro de su columna (Cristian, 14 nov 2026). Vacío = sin orden puesto:
-- esas tareas van al final de la columna, ordenadas como siempre (bloqueo, prioridad, fecha).
alter table public.tareas add column orden double precision;
