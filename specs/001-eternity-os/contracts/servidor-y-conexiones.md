# Contrato · Acciones de servidor y conexiones

Todas devuelven `Resultado<T>` y empiezan por `sesion()` o `soloAdmin()`. Ninguna devuelve nunca un `secreto_cifrado`.

## Contraseñas guardadas (`src/lib/claves.ts`, agente E)

```ts
type ClaveLista = { id: string; servicio: string; usuario: string; quien_ve: ClavePersona[]; actualizado_en: string };
listarClaves(): Promise<Resultado<ClaveLista[]>>            // solo las que llevan mi clave en quien_ve
verClave(id: string): Promise<Resultado<string>>            // el texto, solo si estoy en quien_ve
guardarClave(d: { id?: string; servicio: string; usuario: string; secreto?: string; quien_ve: ClavePersona[] }): Promise<Resultado<ClaveLista>>
borrarClave(id: string): Promise<Resultado<null>>
```

- Crear: cualquiera de los 3. Cambiar o borrar: quien esté en `quien_ve`, o el administrador.
- `secreto` vacío al editar = no se cambia.
- `quien_ve` siempre incluye a quien la crea.

## Perfil (`src/app/(panel)/perfil/acciones.ts`, agente H)

```ts
cambiarContrasena(actual: string, nueva: string): Promise<Resultado<null>>   // comprueba la actual; nueva de 8 o más
```

Nombre y foto se cambian desde el navegador (`perfiles` y el cajón `archivos`).

## Conexiones (`src/app/(panel)/admin/acciones.ts`, agente H; todas `soloAdmin`)

```ts
type ClaveConexion = "dash" | "meta" | "claude" | "gpt";
type EstadoConexion = { clave: ClaveConexion; via: "windsor" | "token" | null; conectada: boolean; conectado_por: ClavePersona | null; conectado_en: string | null; ultimo_ok: string | null; ultimo_error: string | null };
estadoConexiones(): Promise<Resultado<EstadoConexion[]>>
conectar(clave: ClaveConexion, via: "windsor" | "token" | null, secreto: string): Promise<Resultado<EstadoConexion>>  // prueba; si falla, no guarda
probarConexion(clave: ClaveConexion): Promise<Resultado<null>>
desconectar(clave: ClaveConexion): Promise<Resultado<null>>     // borra el secreto
actualizarMetricas(dias: number): Promise<Resultado<{ filas: number; errores: string[] }>>   // 1 a 60
apuntarMetrica(clave: string, fecha: string, valor: number): Promise<Resultado<null>>          // fuente "manual"
```

## Conectores (`src/lib/conexiones/`, agente H)

```ts
export type Fila = { clave: string; fecha: string; valor: number };          // fecha AAAA-MM-DD
export type Conector = {
  probar(secreto: string): Promise<{ ok: true } | { ok: false; error: string }>;
  leer?(secreto: string, desde: string, hasta: string): Promise<Fila[]>;     // sin leer = solo se guarda y se prueba
};
```

Ningún conector lanza una excepción hacia fuera: un 401, un 500 o un corte se devuelven como `{ ok: false, error }` en `probar`, y en `leer` se lanza un `ErrorUsuario` que `actualizarMetricas` recoge en `errores`.

| Archivo | `probar` | `leer` |
|---|---|---|
| `dash.ts` | `tools/list` al MCP | Por cada día: `tools/call` → `funnel` con `{ proyecto: "Maestria", periodo: "rango", desde: día, hasta: día }` |
| `meta-windsor.ts` | Una petición de 1 día | Filas por día con gasto, leads y reproducciones |
| `meta-token.ts` | `GET /me` de la API Graph | `insights` por día de la cuenta publicitaria |
| `claude.ts` | `GET https://api.anthropic.com/v1/models` | — |
| `gpt.ts` | `GET https://api.openai.com/v1/models` | — |

### `dash.ts` · de `funnel` a filas (ver `research.md`, I3)

Dirección: `https://dashboard.eternity.llc/api/mcp`. Petición `POST` con JSON-RPC 2.0 y `Accept: application/json, text/event-stream`. El secreto guardado es el valor completo de la cabecera de autorización.

| `funnel` | `clave` |
|---|---|
| `llamadas` | `llam` |
| `agendados` | `agendas` |
| `ventas` | `cierres` |
| `facturacion` | `fact` |
| `noShow` | `noshow` |

`citasHechas` no se usa: «Asisten a la llamada» va a mano (Cristian, 13 nov 2026).

**Primer paso del agente H, antes de escribir el conector:** hacer esa llamada con `curl` desde la terminal con el token real. Si no responde igual que desde Claude, parar y avisar; mientras, esas métricas quedan «a mano».

### `meta-windsor.ts` y `meta-token.ts`

Devuelven las claves `gasto`, `leads` y `thru`. El nombre exacto de los campos de Windsor y de Meta **no está comprobado**: el agente H lo saca de su documentación oficial y lo prueba con la clave real antes de darlo por bueno. Referencia viva: el dashboard de ads devuelve `spend`, `leads` y `videoViews` (`research.md`, I4).

## Tarea diaria (`src/app/api/cron/metricas/route.ts`, agente H)

`GET`, exige `Authorization: Bearer <CRON_SECRET>`. Hace `actualizarMetricas(2)` (ayer y hoy) con la clave secreta, sin usuario. Programada en `app/vercel.json` una vez al día a las 06:00 UTC. Además calcula y guarda `tcerr` (tareas pasadas a «Hecho» ese día, con fuente `app`).
