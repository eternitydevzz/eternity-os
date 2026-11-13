# Plan de implementación (speckit): Eternity OS

**Rama**: `001-eternity-os` | **Fecha**: 2026-11-13 | **Especificación**: [spec.md](spec.md)

**Entrada**: `specs/001-eternity-os/spec.md`

Este archivo es el plan de diseño que pide speckit. El plan de tareas para los agentes, paso a paso, es [`PLAN.md`](../../PLAN.md).

## Resumen

Convertir `maqueta.html` en una app real para 3 personas: login con email y contraseña, datos compartidos con cambios en vivo, contraseñas cifradas con permisos, y métricas que salen del dashboard de ventas, de Meta Ads o se apuntan a mano. Next.js sobre Supabase y Vercel, copiando piezas del dashboard de ventas. Se construye con una Fase 1 de punta a punta y después 8 agentes en paralelo sobre un esquema y un código compartido congelados.

## Contexto técnico

**Lenguaje y versión**: TypeScript 5, Node 22

**Dependencias principales**: Next.js 16.4.3, React 19.3.0, Tailwind 4, `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.117.3, `lucide-react`, `server-only`

**Almacenamiento**: Postgres de Supabase (proyecto nuevo `eternity-os`), con reglas por fila, cambios en vivo y un cajón de archivos

**Tests**: Vitest 4. Unitarios en el Mac; integración en GitHub Actions contra una base que levanta GitHub

**Plataforma**: web (ordenador y móvil), publicada en Vercel, equipo «Eternity Group», en `os.eternity.llc`

**Tipo de proyecto**: aplicación web, un solo proyecto Next.js

**Rendimiento**: un cambio llega a las otras pantallas en menos de 2 s

**Restricciones**: secretos solo en el servidor; sin Docker en el Mac; una sola migración; español de España

**Tamaño**: 3 usuarios, 13 pantallas, 10 tablas, 4 conexiones

Sin «NEEDS CLARIFICATION» pendientes: lo que no se pudo comprobar tiene salida decidida (la métrica queda «a mano») y está apuntado en `research.md`.

## Comprobación de la constitución

| Principio | Antes del diseño | Después del diseño |
|---|---|---|
| I. La maqueta manda | Cumple | Cumple, con una excepción declarada: los formularios de añadir landings, sistemas y contraseñas no existen en la maqueta (RF-016) |
| II. Solo datos reales | Cumple | Cumple: no se cargan datos de ejemplo; «Sin datos» en vez de ceros |
| III. Secretos en el servidor | Cumple | Cumple: `claves` y `conexiones` sin acceso desde el navegador |
| IV. Lo mínimo para 3 | Cumple | Cumple: una tabla `elementos` en vez de 20; sin dependencias nuevas respecto a ventas |
| V. Cada fase se comprueba | Cumple | Cumple: parada tras la Fase 1 y `quickstart.md` |

Sin incumplimientos que justificar.

## Estructura

### Documentación

```text
specs/001-eternity-os/
├── spec.md
├── plan.md                         # este archivo
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    ├── codigo-compartido.md
    └── servidor-y-conexiones.md
PLAN.md                             # tareas para los agentes
```

`tasks.md` no se crea: las tareas están en `PLAN.md` con el formato de writing-plans.

### Código

```text
GESTION EQUIPO/                     # raíz del repositorio
├── maqueta.html · tareas.md · PLAN.md · specs/ · .specify/
└── app/                            # «Root Directory» en Vercel
    ├── supabase/migrations/20261113000000_inicio.sql
    ├── scripts/sembrar.mjs
    ├── vercel.json
    ├── src/
    │   ├── proxy.ts
    │   ├── app/
    │   │   ├── login/
    │   │   ├── (panel)/{inicio,tareas,departamento/[d],lanzamientos,recursos,chat,dailys,sops,admin,perfil}/
    │   │   └── api/cron/metricas/route.ts
    │   ├── components/             # compartidos + una carpeta por pantalla
    │   └── lib/                    # tipos, constantes, formato, datos/, supabase/, conexiones/, cifrado, sesion
    └── tests/{unit,integracion}/
```

**Decisión de estructura**: un solo proyecto Next.js dentro de `app/`, con el repositorio en la carpeta que ya contiene la maqueta y el plan (`research.md`, I10).

## Seguimiento de complejidad

Nada que justificar.
