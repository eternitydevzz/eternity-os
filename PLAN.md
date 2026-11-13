# Eternity OS · Lo pendiente

**Estado (13 nov 2026):** la app está construida y publicada en **https://os.eternity.llc** (commit `eebc1d2`; tests de GitHub y Vercel en verde). Las Tareas 0, 1, 2, A-H y 11 están hechas. Este archivo solo deja lo que falta.

El plan completo (tareas, reglas, prompts de los agentes y decisiones) está en el historial de git: `git show eebc1d2:PLAN.md`. La especificación sigue en [`specs/001-eternity-os/`](specs/001-eternity-os/) y la maqueta en `maqueta.html`.

## 1. Arranque real (lo hace Cristian)

- [ ] **Accesos de José y Thiago:** mandarles el mensaje con su contraseña temporal (los textos ya están escritos en la sesión del 13 nov). Entran en `os.eternity.llc`, eligen su perfil y la cambian en **Mi perfil**.
- [ ] **Cambiar las 3 contraseñas temporales** (la de Cristian también): quedaron escritas en el chat.
- [ ] **Borrar** `app/scripts/salida/accesos.csv` cuando los tres las hayan cambiado.
- [ ] **Conexiones:** en Administración › Conexiones pegar las claves (Dashboard, Meta, Claude y ChatGPT) y pulsar «Probar» en cada una.
- [ ] **Métricas:** «Actualizar ahora» con 60 días y comparar una semana de Ventas con el dashboard (referencia del 13 nov, 9-12 nov: 122 llamadas, 19 agendas, 3 no-show).
- [ ] **Prueba con dos cuentas a la vez** (Cristian y José en dos navegadores):
  - un mensaje en #general aparece en el otro sin recargar y sube su contador;
  - Thiago no ve el directo Cristian-José;
  - la nota personal de uno no la ve el otro;
  - mencionar a José en un comentario le llega a su campana;
  - arrastrar una nota del calendario de Ventas a otro día y verla moverse en el otro.
- [ ] **Supabase:** cerrar el registro de cuentas nuevas (Authentication → Sign In / Providers → «Allow new users to sign up» desactivado).

## 2. Lo que falta saber

| Qué | Para qué |
|---|---|
| Qué cuenta de anuncios y qué clave de Windsor.ai (o token de Meta) usa Eternity | Conectar Meta Ads. Los dos conectores están hechos pero sin probar con clave real |
| Los demás sistemas que usa el equipo, con su enlace | Hoy solo hay Dashboard de Ventas y Academy. Marketing no tiene ninguna herramienta |

## 3. Sin probar con datos reales

- Conectores de Meta (Windsor.ai y token), Claude y ChatGPT. El del dashboard sí respondió con el token real.
- Todo lo que pide dos personas a la vez (apartado 1).
- Mover una nota del calendario de día con el ratón.
- Los últimos cambios (sin barras de desplazamiento, sistemas nuevos, colores de Inicio) vistos con sesión.

## 4. Diferencias pequeñas con la maqueta (opcionales; Cristian decide si se arreglan)

- La tarjeta de tarea no cuenta los comentarios.
- Las tareas que se repiten (M3, M5) no crean la siguiente al pasar a «Hecho».
- No sale el aviso «Hola, Cristian» al entrar.
- La pestaña activa del departamento se ve con poco contraste en modo claro.
- Las pestañas del departamento ocupan 3 filas a 375 px.
- En Lanzamientos arriba pone «empieza en 11 días» y en el resumen «10 días y 17 h».
- Las contraseñas guardadas no van en vivo: se recargan al abrir la pestaña.
- El chat no pone el chip «Tarea M10» en un mensaje pasado a tarea.
