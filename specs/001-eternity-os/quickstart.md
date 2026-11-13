# Guía de comprobación · Eternity OS

Cómo arrancar y cómo comprobar que funciona de punta a punta. Los detalles de datos y firmas están en `data-model.md` y `contracts/`.

## Antes de empezar

- Node 25 en el Mac (Vercel y GitHub usan Node 24), la CLI de Supabase con sesión (comprobado: la tiene) y la de Vercel.
- La Tarea 0 de `PLAN.md` hecha: proyecto de Supabase `eternity-os`, proyecto de Vercel `eternity-os` y `app/.env.local` con: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `CLAVE_CIFRADO`, `CRON_SECRET`.

## Arrancar

```bash
cd app && npm ci
```
```bash
supabase link --project-ref <ref de eternity-os> && supabase db push
```
```bash
node --env-file=.env.local scripts/sembrar.mjs
```
```bash
node --env-file=.env.local scripts/sembrar.mjs --confirmar
```
```bash
npm run dev
```

La primera vez que se lanza `sembrar.mjs` (sin `--confirmar`) solo dice lo que haría: «3 usuarios, 51 tareas, 12 sistemas».

## Comprobaciones automáticas

```bash
npx tsc --noEmit && npm run lint && npm run test:unit && npm run build
```

Tiene que acabar sin errores. Los tests de integración (`tests/integracion/`) corren en GitHub en cada subida, contra una base que GitHub levanta; en el Mac no (sin Docker).

## Comprobaciones a mano, en la app publicada

Dos navegadores: **A** con Cristian, **B** con José. Un tercero con Thiago para los permisos.

### 1 · Entrar (Historia 1)
- A: elegir Cristian, contraseña buena → entra en Inicio. Contraseña mala → error y no entra.
- Sin sesión, abrir `/tareas` → manda a `/login`.

### 2 · Tarea en vivo (Historia 1)
- A y B en Marketing › Tablero. A arrastra «M1 · Grabar nuevos anuncios» a «En curso» → en B cambia de columna en menos de 2 s.
- B cierra la tapa del portátil 1 minuto, A mueve otra tarea, B vuelve → B la ve movida sin recargar.
- A cambia la prioridad de M2 y B, a la vez, su fecha → quedan los dos cambios.

### 3 · Todas las pantallas (Historia 2)
Con la maqueta abierta al lado, en ordenador y en 375 px, en claro y en oscuro:

| Pantalla | Qué se hace | Qué tiene que pasar |
|---|---|---|
| Inicio | Abrir | Tus 3 tareas más urgentes reales; departamentos con sus cuentas reales |
| Mis tareas | Ordenar por prioridad; crear una nota | La nota no la ve B |
| Ficha de tarea | Subtarea, comentario con @José, bloqueo | B recibe la notificación; el bloqueo sale en Inicio |
| Departamento | Las 7 pestañas; nota en el calendario y moverla; carpeta y documento | B lo ve |
| Lanzamientos | Crear «Black Friday» (24-27 nov); pieza de historias; checklist | Las 7 pestañas responden |
| Recursos | Añadir una landing y un sistema; moverlos a una carpeta | B lo ve |
| Chat | A escribe en #general | B lo ve sin recargar y sube su contador |
| Chat | Directo A-B | Thiago no lo ve |
| Dailys | Subir una daily con enlace de Loom y 2 acuerdos; pasar uno a tarea | La tarea aparece en su tablero |
| SOPs | Subir un SOP con 3 pasos | Sale en su departamento |
| Mi perfil | Cambiar nombre y foto; cambiar contraseña con la actual mal | El nombre cambia en B; la contraseña no cambia |
| Administración | Entrar con B | B no la ve en el menú y `/admin` lo manda a Inicio |
| ⌘K, tema, Escape | Buscar «M10»; cambiar tema; cerrar una ventana | Como en la maqueta |

### 4 · Contraseñas (Historia 3)
- A guarda una contraseña real visible solo para Cristian.
- En el panel de Supabase, tabla `claves`: `secreto_cifrado` empieza por `v1:` y no se lee.
- Thiago: no está en su lista.

### 5 · Conexiones y métricas (Historia 4)
- A conecta el Dashboard con su token → «Conectado». «Probar» → «Conexión correcta».
- A pega una clave falsa en Meta → error, y sigue «Sin conectar».
- A pulsa «Actualizar ahora» (7 días) → Ventas › Métricas enseña llamadas y agendas. Comparar con el dashboard de ventas la misma semana: tienen que coincidir. (Referencia del 13 nov, semana del 9 nov: 122 llamadas, 19 agendas, 2 no-show.)
- A apunta a mano «Seguidores nuevos» de ayer → aparece en Marketing.
- Una métrica sin dato dice «Sin datos».

### 6 · Arranque del equipo
- José y Thiago entran, cambian su contraseña y mueven una tarea.
