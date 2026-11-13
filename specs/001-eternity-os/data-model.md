# Modelo de datos · Eternity OS

Todo nace en **una sola migración**: `app/supabase/migrations/20261113000000_inicio.sql`. «Los 3» = cualquier usuario con sesión. El navegador entra con la clave pública y las reglas por fila; el servidor, con la clave secreta, solo para `claves`, `conexiones` y escribir `metricas_dia`.

## Tablas

### `perfiles`
| Campo | Tipo | Nota |
|---|---|---|
| `id` | uuid, clave | El id del usuario de Supabase |
| `clave` | texto, único | `C`, `J` o `T` (así se guardan los responsables, como en la maqueta) |
| `nombre`, `rol` | texto | |
| `foto_url` | texto, opcional | Archivo en el cajón `archivos` |
| `es_admin` | sí/no | Solo Cristian |

Permisos: leen los 3; cada uno cambia su fila, menos `clave` y `es_admin`.

### `tareas`
| Campo | Tipo | Nota |
|---|---|---|
| `id` | texto, clave | `M1`, `V3`… Las nuevas: letra del departamento + siguiente número |
| `titulo` | texto, obligatorio | |
| `departamento` | `mk`, `ve`, `de`, `fu` | |
| `subarea` | texto | Tiene que existir en las subáreas del departamento |
| `responsables` | lista de `C`/`J`/`T` | Al menos uno |
| `prioridad` | 1, 2 o 3 | 1 = alta |
| `fecha` | fecha, opcional | Las 51 iniciales van vacías |
| `estado` | `pendiente`, `curso`, `hecho` | Cualquier cambio entre los tres vale |
| `descripcion`, `bloqueo`, `repeticion` | texto | Vacío = no tiene |
| `lanzamiento_id` | uuid, opcional | Apunta a un `elementos` de tipo `lanzamiento` |
| `subtareas` | JSON | `[{ n, hecha }]` |
| `adjuntos` | JSON | `[{ nombre, url }]` |
| `hecho_en` | fecha y hora, opcional | La pone un disparador al pasar a `hecho` y la quita al salir. De aquí sale la métrica «Tareas cerradas» |
| `creado_por`, `creado_en`, `actualizado_en` | | `actualizado_en` lo pone un disparador |

Permisos: los 3 leen y escriben.

### `tarea_actividad`
`id`, `tarea_id` (se borra con la tarea), `autor` (`C`/`J`/`T`), `tipo` (`comentario` o `registro`), `texto`, `creado_en`. Los 3 leen y añaden; nadie cambia ni borra.

### `mensajes`
`id`, `canal`, `autor`, `texto`, `responde_a` (opcional, mismo canal), `reacciones` (JSON `{ visto:[…], hecho:[…], ok:[…] }`), `creado_en`.
`canal` es `general`, `mk`, `ve`, `de`, `fu`, `lanz` o un directo `dm:C-J` (las dos claves en orden alfabético).
Permisos: canales, los 3. Directos, solo las dos personas del nombre del canal. Nadie borra.

### `lecturas`
`persona`, `canal`, `leido_hasta`. Clave: (`persona`, `canal`). Cada uno las suyas.

### `elementos`
`id` (uuid), `tipo`, `datos` (JSON), `propietario` (uuid opcional), `creado_por`, `actualizado_en`.
Permisos: sin `propietario`, los 3 leen y escriben; con `propietario`, solo esa persona. Los tipos `aviso`, `cabecera_metricas` y `meta_semana` los escribe solo el administrador.

| `tipo` | `datos` (mismos campos que la maqueta) | Líneas de la maqueta |
|---|---|---|
| `subareas` | `{ d, nombres: [] }`, uno por departamento | 763-768 |
| `sop` | `{ n, d, q, tipo, url, dur, rev, pasos: [] }` | 885-894 |
| `documento` | `{ n, d, q, url, act, c, fav }` | 896-916 |
| `carpeta` | `{ n, color, d }` | 917-918 |
| `evento` | `{ tipo: "nota"\|"evento", t, f, hora, q: [], d }` | 920-931 |
| `lanzamiento` | `{ n, ini, fin, nota }` | 951-954 |
| `pieza` | `{ l, canal, f, hora, t, q, est, copy }` | 955-974 |
| `check_lanzamiento` | `{ l, f, n, q, hecha }` | 986-991 |
| `daily` | `{ f, dur, q: [], tipo, url, resumen, acuerdos: [{ t, q, tarea }] }` | 975-979 |
| `config_dailys` | `{ hora, canceladas: [], horas: {}, extras: [] }`, uno solo | 1050 |
| `nota_personal` (con propietario) | `{ t, color, fija }` | 1024 |
| `foco` (con propietario) | `{ f, t }` | 1025 |
| `mision` | `{ d, f, ids: [] }` | 1016 |
| `aviso` | `{ k: "semanal"\|"entrada", on, titulo, txt, v }` | 1022 |
| `aviso_visto` (con propietario) | `{ t, v }` | 1022 |
| `landing` | `{ n, tag, url, variantes: [] }` | 845-854 |
| `sistema` | `{ n, d, c, q: [], url }` | 855-868 |
| `carpeta_recurso` | `{ pestana: "landings"\|"sistemas"\|"claves", n, color, dentro: [] }` | 1044-1048 |
| `cabecera_metricas` | `{ d, claves: [4] }` | 1875 |
| `meta_semana` | `{ d, metas: [[texto, clave, objetivo]] }` | 1903-1908 |

### `claves` (contraseñas guardadas)
`id`, `servicio`, `usuario`, `secreto_cifrado` (`v1:…`), `quien_ve` (lista de `C`/`J`/`T`), `actualizado_en`, `actualizado_por`.
Permisos: **ninguno desde el navegador.** Solo el servidor, que antes comprueba que quien pide está en `quien_ve`.

### `conexiones`
`clave` (`dash`, `meta`, `claude`, `gpt`), `via` (solo `meta`: `windsor` o `token`), `secreto_cifrado`, `conectado_por`, `conectado_en`, `ultimo_ok`, `ultimo_error`.
Permisos: **ninguno desde el navegador.** Solo el servidor y solo si quien pide es administrador.

### `metricas_dia`
`clave` (una de las 45 series base de la maqueta, líneas 1856-1862), `fecha`, `valor`, `fuente` (`dash`, `meta`, `app`, `manual`). Clave: (`clave`, `fecha`).
Las 5 métricas que son un cociente (`cpl`, `cpr`, `tagenda`, `tcierre`, `tresuelta`; línea 1863) no se guardan: se calculan al enseñarlas.
Permisos: los 3 leen; escribe solo el servidor. Un valor apuntado a mano no lo pisa una fuente, y al revés tampoco: gana el último que escribe y queda su `fuente`.

### `notificaciones`
`id`, `para` (uuid), `icono`, `tono`, `titulo`, `detalle`, `enlace`, `leida`, `creado_en`. Cada uno lee y marca las suyas; cualquiera de los 3 puede crear una para otro.

## Archivos

Un cajón `archivos`, privado: `fotos/<id del usuario>` y `adjuntos/<id de la tarea>/<nombre>`. Los 3 leen; cada uno escribe su foto; los 3 escriben adjuntos. Tope de 10 MB por archivo.

## Cambios en vivo

Activados en `tareas`, `tarea_actividad`, `mensajes`, `elementos` y `notificaciones`.

## Datos iniciales (`app/scripts/sembrar.mjs`)

3 usuarios y perfiles · 4 `subareas` (líneas 763-768) · 51 `tareas` sin fecha · 12 `sistema` · 1 `config_dailys` con la hora `09:30` · 2 `aviso` apagados y vacíos.
