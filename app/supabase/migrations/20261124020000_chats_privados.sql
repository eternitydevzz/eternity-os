-- Chats privados con personas nuevas (Cristian, 24 nov): la regla solo aceptaba dm:C-J, dm:C-T y dm:J-T,
-- así que con Jordi (O) no se podía escribir por privado. Ahora vale «dm:» + dos claves distintas en orden
-- alfabético (como las forma la app, dmId), p. ej. dm:C-O o dm:O-T. Quién lo ve lo siguen diciendo las reglas por fila.
alter table public.mensajes drop constraint mensajes_canal_check;
alter table public.mensajes add constraint mensajes_canal_valido check (
  canal in ('general', 'mk', 've', 'de', 'fu', 'lanz')
  or (canal ~ '^dm:[A-Z]-[A-Z]$' and substr(canal, 4, 1) < substr(canal, 6, 1))
);
