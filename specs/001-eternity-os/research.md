# Investigación (Fase 0 de speckit) · Eternity OS

Cada punto dice qué se decidió, por qué, qué más se miró y **qué está comprobado**. Fecha: 13 nov 2026.

## I1 · Tecnología

- **Decisión:** Next.js 16.4.3, React 19.3.0, Tailwind 4, `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.117.3, `lucide-react`, Vitest 4, TypeScript 5. Publicada en Vercel.
- **Por qué:** lo eligió Cristian; es lo que usa el dashboard de ventas, así que se copian piezas hechas.
- **Alternativa descartada:** reutilizar el HTML de la maqueta con Supabase (propuesta mía; Cristian eligió Next.js).
- **Comprobado:** versiones leídas en `VENTAS/app/package.json`. Existen y se pueden copiar: `src/lib/cifrado.ts`, `src/lib/supabase/{server,admin}.ts`, `src/proxy.ts`, `src/app/login/`, `src/components/{portal,modal,ui,toasts}.tsx`, `.github/workflows/tests.yml`.

## I2 · Base de datos

- **Decisión:** proyecto nuevo de Supabase llamado `eternity-os`, en la organización «eternitydevzz's Org», región East US (North Virginia), como el de ventas.
- **Por qué:** separa las contraseñas y el chat de los leads de ventas; un fallo aquí no tumba el dashboard.
- **Comprobado:** la CLI de Supabase (2.90.0) tiene sesión en este Mac y la organización ya tiene 4 proyectos (`creatuagencia-maestria`, `eternity-dashboard-ventas`, `programa-maestria`, `lanzador-whatsapp`), así que no hay límite de 2. Cristian confirma que el plan es de pago.
- **Sin comprobar:** lo que cuesta al mes un proyecto más.

## I3 · Dashboard de ventas: por dónde se leen las cifras

- **Decisión:** por su MCP, que es una dirección web: `https://dashboard.eternity.llc/api/mcp`, con el token en una cabecera. El servidor de Eternity OS le manda una petición JSON-RPC (`tools/call`) a la herramienta `funnel` con `periodo: "rango"` y `desde` = `hasta` = el día, y guarda lo que devuelve.
- **Comprobado:** la dirección está en la configuración de Claude de este Mac. Llamé a `funnel` (semana del 9 nov, proyecto Maestria) y respondió: `llamadas` 122, `agendados` 19, `noShow` 2, `ventas` 0, `facturacion` 0, `totalLeads` 61, `citasHechas` 0, y una serie por día de leads y de facturación.
- **Sin comprobar:** que la misma llamada funcione desde un servidor (es el primer paso de la tarea H). En la copia local de `VENTAS/app/src` no encontré el código de `/api/mcp`: la copia puede estar atrasada respecto a GitHub.
- **Qué da y qué no:**

| Métrica de la maqueta | Campo de `funnel` | Estado |
|---|---|---|
| Llamadas hechas (`llam`) | `llamadas` | Comprobado |
| Agendas (`agendas`) | `agendados` | Comprobado |
| Ventas cerradas (`cierres`) | `ventas` | Comprobado |
| Facturación (`fact`) | `facturacion` | Comprobado |
| No se presentan (`noshow`) | `noShow` | Comprobado |
| Asisten a la llamada (`asist`) | — | A mano (Cristian, 13 nov: no va ahora) |
| Leads contactados (`contactos`), reagendadas (`reag`), recontactos (`recont`), mensajes (`msj`) | No están en `funnel` | A mano. La herramienta `kpis` podría dar «contactados»: sin mirar |

- **Alternativa descartada:** leer la base de ventas con su clave secreta (demasiado poder para lo que hace falta).

## I4 · Meta Ads

- **Decisión:** dos vías tras la misma interfaz. **Windsor.ai es la principal** y el token de Meta la segunda.
- **Por qué:** es como está hecho el dashboard de ads que indicó Cristian.
- **Comprobado:** `https://ads-dashboard-emelyn.onrender.com/` dice en su pie «Datos vía Windsor.ai · Meta Ads» y ofrece leer de Meta en vivo si se añade una variable `META_…`. Su `/api/metrics?range=last_7d` devuelve filas por día y anuncio con `date`, `spend`, `impressions`, `clicks`, `leads`, `registrations`, `videoViews`, `landingPageViews`.
- **Aclarado por Cristian (13 nov):** ese dashboard era solo un ejemplo para ver cómo funciona Windsor. No se usa ni se toca. Qué cuenta y qué clave usa Eternity se decide después.
- **Sin comprobar:** los nombres exactos de los campos de Windsor; que `videoViews` sea lo mismo que ThruPlays; precio y límites de Windsor.
- **Qué alimenta:** gasto, leads y coste por lead (seguro si la cuenta es la buena) y ThruPlays (por confirmar el campo).

## I5 · GoHighLevel

- **Decisión:** fuera de esta versión. Su tarjeta no sale en Conexiones.
- **Por qué:** Cristian, 13 nov: «con el dashboard sobra, así que descártalo». Leads y agendas ya llegan por el dashboard.

## I6 · Claude y ChatGPT

- **Decisión:** se guardan cifradas y se prueban (una llamada mínima a cada API). Ninguna función las usa todavía.
- **Por qué:** Cristian, 13 nov: «déjalo así, solo para tenerlo en cuenta».

## I7 · Cómo se guardan los datos de poco volumen

- **Decisión (criterio mío):** una tabla `elementos` con una columna `tipo` y otra `datos` en JSON para SOPs, documentos, carpetas, eventos, lanzamientos, piezas, dailys, notas, avisos, landings, sistemas y configuración. Tablas propias para tareas, actividad, mensajes, lecturas, contraseñas, conexiones, métricas y notificaciones.
- **Por qué:** con 3 usuarios el volumen es mínimo, y ningún agente necesita tocar la base después de la Fase 1, que es lo que permite trabajar en paralelo.
- **Lo que pierde:** la base no valida la forma de esos datos; la validan los tipos del código.
- **Alternativa descartada:** unas 20 tablas, una por cosa. Más correcto, pero cada pantalla nueva pediría una migración.

## I8 · Cambios en vivo

- **Decisión:** el navegador se suscribe a los cambios de `tareas`, `tarea_actividad`, `mensajes`, `elementos` y `notificaciones`, y cambia solo la fila afectada en pantalla. Al reconectar o volver a la pestaña, vuelve a pedir los datos.
- **Por qué:** en ventas el tiempo real tumbó la base con 9 personas porque cada cambio recargaba las pantallas de todos (`VENTAS/app/docs/plan.md`, apartado 2-1). Aquí no se recarga nada y son 3 personas.

## I9 · Cifrado

- **Decisión:** `cifrar` y `descifrar` de ventas (AES-256-GCM, clave maestra en `CLAVE_CIFRADO`, formato `v1:` + base64), copiados tal cual. Una `CLAVE_CIFRADO` nueva solo para esta app.
- **Comprobado:** leí `VENTAS/app/src/lib/cifrado.ts` entero.

## I10 · Dónde vive el código

- **Decisión (criterio mío):** el repositorio es la carpeta `GESTION EQUIPO/` entera y la app de Next.js va en `GESTION EQUIPO/app/`. En Vercel se pone «Root Directory» = `app`.
- **Por qué:** así el plan, la maqueta, `tareas.md` y `specs/` están en el mismo repositorio y los agentes los ven desde su copia de trabajo.
- **Detalle:** las 45 copias `.maqueta-antes-*.html` no se suben (van en `.gitignore`).
- **Alternativa descartada:** repositorio solo en `app/`, como ventas: el plan y la maqueta quedarían fuera.

## I11 · Datos iniciales

- **Decisión:** las 51 tareas de `tareas.md` sin fecha (Cristian, 13 nov), con su departamento, subárea, responsables, prioridad y estado «Por hacer». Se conserva la repetición de M3 («cada semana») y M5 («cada día»). Los 12 sistemas con nombre y descripción. Nada más.
- **Comprobado:** la maqueta tiene una autocomprobación que exige 51 tareas (línea 2938).

## I12 · La maqueta: qué leí

- **Leído entero:** HTML (692-741), datos y estado (745-1058), login y navegación (1112-1213), métricas (1854-1913), conexiones (2632-2660), contraseñas (2834-2843), notificaciones, tema, teclado y autocomprobaciones (2900-2951), y el CSS hasta la línea 450.
- **Con índice y recorrido en el navegador:** el resto. Los límites de cada sección de `PLAN.md` salen de los comentarios de cabecera de la maqueta y de dónde empieza cada `VISTAS.x`: son exactos para las secciones y aproximados dentro de ellas.
- **Hallazgos:** las contraseñas, las landings y los sistemas son listas fijas en la maqueta, sin formulario de añadir (RF-016). El onboarding está en los datos pero ninguna pantalla lo usa. Las autocomprobaciones del final (2935-2951) se convierten en tests.
