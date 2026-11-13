# Especificación: Eternity OS (de la maqueta a la app real)

**Rama**: `001-eternity-os` · **Creada**: 2026-11-13 · **Estado**: borrador, pendiente de Cristian

**Origen**: `maqueta.html` (aprobada), `tareas.md`, `VENTAS/app/docs/manual-branding-rojo.md` y las respuestas de Cristian del 13 nov 2026.

## Historias de uso y cómo se prueban

### Historia 1 · Entrar y mover una tarea que ve otro (P1)

Cristian entra con su email y contraseña, ve las tareas reales del equipo, mueve una de columna y José la ve cambiar sin recargar.

**Por qué es la primera:** demuestra de punta a punta lo que la maqueta no tiene: login real, base compartida y cambios en vivo.

**Prueba independiente:** dos navegadores con dos cuentas en la app publicada.

1. **Dado** que Cristian tiene cuenta, **cuando** pone su email y su contraseña, **entonces** entra en Inicio.
2. **Dado** una contraseña equivocada, **cuando** pulsa Entrar, **entonces** ve un error y no entra.
3. **Dado** que Cristian y José están en Marketing › Tablero, **cuando** Cristian arrastra «M1» a «En curso», **entonces** en la pantalla de José cambia de columna en menos de 2 segundos.

### Historia 2 · Trabajar el día a día en todas las pantallas (P2)

Las 3 personas usan Inicio, Mis tareas, los 4 departamentos, Lanzamientos, Recursos, Chat, Dailys, SOPs y Mi perfil igual que en la maqueta, con datos que comparten.

**Prueba independiente:** la lista de comprobación de `quickstart.md`, pantalla por pantalla, comparando con la maqueta abierta al lado.

1. **Dado** que José escribe en #general, **cuando** Cristian tiene el chat abierto, **entonces** el mensaje aparece sin recargar.
2. **Dado** un mensaje directo entre Cristian y José, **cuando** Thiago abre el chat, **entonces** no lo ve.
3. **Dado** una nota personal de Cristian, **cuando** José abre Mis tareas, **entonces** no la ve.
4. **Dado** que Thiago menciona a Cristian en un comentario, **cuando** Cristian abre la campana, **entonces** tiene la notificación.

### Historia 3 · Contraseñas guardadas, cifradas y con permisos (P3)

En Recursos › Contraseñas cada persona ve solo las de «Quién la ve», y en la base están cifradas.

1. **Dado** que Cristian guarda una contraseña solo para él, **cuando** Thiago abre Contraseñas, **entonces** no aparece en su lista.
2. **Dado** esa contraseña, **cuando** alguien mira la fila en la base, **entonces** ve `v1:…` y no el texto.
3. **Dado** que Thiago pide verla por su id, **cuando** llama al servidor, **entonces** recibe un error.

### Historia 4 · Métricas reales y conexiones (P4)

Cristian conecta el dashboard de ventas, Meta Ads, Claude y ChatGPT desde Administración. Las métricas salen de su fuente o se apuntan a mano.

1. **Dado** un token bueno del dashboard, **cuando** Cristian pulsa Conectar, **entonces** queda «Conectado» y «Probar» dice que va bien.
2. **Dado** una clave falsa, **cuando** pulsa Conectar, **entonces** ve el error y no queda conectado.
3. **Dado** el dashboard conectado, **cuando** corre la lectura diaria, **entonces** Ventas › Métricas enseña llamadas y agendas iguales a las del dashboard para esos días.
4. **Dado** una métrica sin fuente, **cuando** Cristian la apunta a mano, **entonces** aparece en su departamento.
5. **Dado** un día sin dato, **cuando** se abre Métricas, **entonces** dice «Sin datos», no cero.

### Casos límite

- Dos personas cambian la misma tarea a la vez: no se pierde el cambio de campos distintos; en el mismo campo gana el último.
- Se corta la conexión en vivo: al volver, la pantalla se pone al día sola.
- Una conexión deja de funcionar: la tarjeta dice el error y las métricas guardan lo último bueno.
- En el móvil no se puede arrastrar: el estado se cambia desde la ficha de la tarea.
- Se pierde `CLAVE_CIFRADO`: la app dice que hay que volver a pegar la contraseña; no enseña basura.
- Texto con HTML en el chat o en un comentario: se ve como texto, no se ejecuta.

## Requisitos

### Funcionales

- **RF-001** Entrar con email y contraseña. Tres cuentas: `info@eternity.llc` (Cristian, administrador), `jose@eternity.llc` (José) y `Thiagovoiro03@gmail.com` (Thiago). Sin registro público.
- **RF-002** La pantalla de entrada es la de la maqueta: elegir perfil y poner la contraseña.
- **RF-003** Cada persona cambia su nombre, su foto y su contraseña en Mi perfil; cambiar la contraseña pide la actual.
- **RF-004** Solo el administrador ve Administración.
- **RF-005** Tareas: crear, cambiar, mover entre «Por hacer», «En curso» y «Hecho», subtareas, comentarios con menciones, actividad, bloqueo, repetición, adjuntos (enlaces y archivos), subáreas editables.
- **RF-006** Los cambios en tareas, chat, documentos y demás datos compartidos aparecen en las otras pantallas abiertas sin recargar.
- **RF-007** Las 13 pantallas de la maqueta con todas sus pestañas: Inicio, Mis tareas, 4 departamentos (Tablero, Calendario, Lista, Métricas, Documentos, Herramientas, Marca), Lanzamientos (Resumen, Calendario, Historias, Reels, WhatsApp, Checklist, Tareas), Recursos (Landings, Sistemas y accesos, Contraseñas, Documentos), Chat, Dailys (Calendario, Grabaciones), SOPs y procesos (SOPs, Skills de Claude), Administración (Personas, Mensajes al entrar, Conexiones, Métricas) y Mi perfil.
- **RF-008** Chat con canales, mensajes directos, hilos, reacciones, menciones, contador de sin leer y «pasar a tarea».
- **RF-009** Contraseñas guardadas: cifradas en la base, visibles solo para las personas de «Quién la ve», pedidas una a una.
- **RF-010** Conexiones de esta versión: Dashboard de ventas (por su MCP), Meta Ads (por Windsor.ai o por token de Meta), Claude y ChatGPT. **GoHighLevel queda fuera** (Cristian, 13 nov: «con el dashboard sobra»).
- **RF-011** Cada conexión se prueba antes de guardarse y su clave no vuelve nunca al navegador.
- **RF-012** Métricas: de su fuente cuando la hay, calculadas por la app cuando salen de las tareas, y apuntadas a mano el resto. Los 4 números de cabecera y las 3 metas semanales de cada departamento los elige el administrador.
- **RF-013** Notificaciones dentro de la app: mención, tarea asignada, tarea movida por otra persona y tarea bloqueada.
- **RF-014** Buscador global (⌘K), tema claro u oscuro, y cerrar ventanas con Escape, como en la maqueta.
- **RF-015** La app arranca con las 51 tareas de `tareas.md` **sin fechas**, las 3 personas, los 4 departamentos con sus subáreas y los 12 sistemas (solo nombre y descripción).
- **RF-016** Formularios para añadir y editar landings, sistemas y contraseñas. **No están en la maqueta** (allí eran listas fijas): se hacen con las mismas piezas que el resto de ventanas.

### Entidades

Persona, Tarea, Actividad de tarea, Mensaje, Lectura, Elemento (SOP, documento, carpeta, evento, lanzamiento, pieza, checklist, daily, nota personal, aviso, landing, sistema…), Contraseña guardada, Conexión, Métrica diaria, Notificación. Detalle en `data-model.md`.

## Criterios de éxito

- **CE-001** Las 3 personas entran y cada una mueve una tarea real el primer día.
- **CE-002** Un cambio de una persona se ve en la pantalla de otra en menos de 2 segundos.
- **CE-003** En la tabla de contraseñas no se puede leer ninguna a simple vista.
- **CE-004** Ninguna pantalla enseña un dato de ejemplo de la maqueta.
- **CE-005** Las 13 pantallas pasan la comparación con la maqueta en ordenador y en móvil (375 px), en claro y en oscuro.
- **CE-006** Las cifras de Ventas de una semana coinciden con las del dashboard de ventas para esa semana.

## Fuera de esta versión

Registro público, más de 3 usuarios, GoHighLevel, avisos por email o al móvil, transcribir dailys con IA (Claude y ChatGPT se conectan pero ninguna función las usa todavía), escribir datos en Meta o en el dashboard, editar o borrar mensajes del chat, y el onboarding de personas nuevas (está en los datos de la maqueta pero ninguna pantalla lo enseña).

## Supuestos

- Vercel «Eternity Group» es de pago (lo dice el plan de ventas) y admite una tarea programada al día. Sin comprobar.
- La cuenta de Windsor.ai del dashboard de ads es de Eternity y su clave se puede usar aquí. Sin comprobar.
- El MCP del dashboard acepta llamadas desde un servidor con el mismo token que usa Claude. Comprobado solo desde Claude.
