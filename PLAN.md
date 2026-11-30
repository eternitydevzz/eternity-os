# Eternity OS · Lo pendiente

**Estado (29 nov 2026):** la app está publicada en **https://os.eternity.llc**. Este archivo solo deja lo que falta y un resumen de lo hecho.

El plan completo original (tareas, reglas, prompts y decisiones) está en el historial de git: `git show eebc1d2:PLAN.md`. La especificación sigue en [`specs/001-eternity-os/`](specs/001-eternity-os/) y la maqueta en `maqueta.html`.

## Regla de seguridad (29 nov)

- En el Mac solo se corren los tests unitarios: `npx vitest run tests/unit`. **`app/.env.local` apunta a la base real.**
- Los de integración solo corren en GitHub (Supabase local). Desde el 29 nov se niegan a arrancar si la base no es local (`app/tests/apoyo/solo-local.ts`).
- El 29 nov se corrieron por error contra la base real, borraron los perfiles de C, J y T y se restauró la copia de ese día de las 10:23 UTC. No se perdió nada.

## 1. Arranque real (lo hace Cristian)

- [x] Accesos de José y Thiago; las 3 contraseñas temporales cambiadas.
- [ ] **Borrar** `app/scripts/salida/accesos.csv` (ya se puede: las contraseñas que tiene ya no valen).
- [x] Supabase: registro de cuentas nuevas cerrado.
- [x] Prueba con dos cuentas a la vez (chat en vivo, privados, notas, menciones, mover notas).
- [ ] **Conexiones:** en Administración › Conexiones pegar las claves (Dashboard, Meta, Claude y ChatGPT) y pulsar «Probar». El 29 nov la tabla `conexiones` estaba vacía: ninguna conectada.
- [ ] **Métricas:** «Actualizar ahora» con 60 días y comparar una semana de Ventas con el dashboard (referencia del 13 nov, 9-12 nov: 122 llamadas, 19 agendas, 3 no-show).

## 2. Lo que falta saber

| Qué | Para qué |
|---|---|
| Qué cuenta de anuncios y qué clave de Windsor.ai (o token de Meta) usa Eternity | Conectar Meta Ads. Los dos conectores están hechos pero sin probar con clave real |
| Los demás sistemas que usa el equipo, con su enlace | Hoy solo hay Dashboard de Ventas y Academy. Marketing no tiene ninguna herramienta |

## 3. Sin probar con datos reales

- Conectores de Meta (Windsor.ai y token), Claude y ChatGPT.
- **Ordenar arrastrando dentro de un día (29 nov)** en Lanzamientos (calendario y «Mensajes del día»), Departamentos y Dailys: hecho y con tests, sin probar en el navegador con sesión. En móvil no se puede arrastrar.

## 4. Diferencias pequeñas con la maqueta (opcionales; Cristian decide si se arreglan)

- La tarjeta de tarea no cuenta los comentarios.
- Las tareas que se repiten (M3, M5) no crean la siguiente al pasar a «Hecho».
- No sale el aviso «Hola, Cristian» al entrar.
- La pestaña activa del departamento se ve con poco contraste en modo claro.
- Las pestañas del departamento ocupan 3 filas a 375 px.
- En Lanzamientos arriba pone «empieza en 11 días» y en el resumen «10 días y 17 h».
- Las contraseñas guardadas no van en vivo: se recargan al abrir la pestaña.
- El chat no pone el chip «Tarea M10» en un mensaje pasado a tarea.

## 5. Hecho después del 13 nov (resumen; el detalle en `git log`)

- **14 nov:**
  - ordenar arrastrando las tarjetas del tablero, las pestañas, las subáreas y las subtareas;
  - Ctrl+Z para deshacer las últimas 10 acciones;
  - check y borrado rápido en las tarjetas;
  - piezas con varios mensajes del día, cualquier archivo y links;
  - pestaña Documentos en Lanzamientos;
  - editar las fases del lanzamiento.
- **24 nov:**
  - añadir personas desde Administración (ya no solo C, J y T; entra Jordi, clave O);
  - privados con personas nuevas;
  - MCP para Claude Code con una clave por administrador (todo lo de un admin);
  - Next.js 16.4.6.
- **25 nov:** ficha de acceso de cada persona, solo para Cristian (email, contraseña, enlace mágico y rol).
- **29 nov:**
  - ordenar arrastrando dentro de un día en todos los calendarios (columna nueva `tareas.orden_dia`, ya aplicada en la base);
  - freno en los tests de integración;
  - contraseñas guardadas: un admin ya no puede editar una que no ve (solo borrarla).
