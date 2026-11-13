import "server-only";
import { ErrorUsuario } from "@/lib/resultado";
import { num, pedir, pedirOLanzar, sumarPorDia, type Conector, type Fila } from "@/lib/conexiones/tipos";

// Meta Ads con un token de acceso (API Graph). Versión v25.0 (caduca el 29 jul 2028, según developers.facebook.com, 13 nov 2026).
// SIN PROBAR con un token real: los campos (spend, actions con action_type «lead», video_thruplay_watched_actions) salen de la
// documentación de Insights, que no se pudo abrir hoy (404).
const GRAPH = "https://graph.facebook.com/v25.0";
const QUIEN = "Meta", QUE = "el token";
const init = (token: string): RequestInit => ({ headers: { Authorization: `Bearer ${token}` } });

type Accion = { action_type?: string; value?: string };
type FilaInsights = { date_start?: string; spend?: string; actions?: Accion[]; video_thruplay_watched_actions?: Accion[] };
const suma = (xs: Accion[] | undefined, tipo?: string) => {
  const v = (xs ?? []).filter((a) => !tipo || a.action_type === tipo);
  return v.length ? v.reduce((s, a) => s + num(a.value), 0) : null;
};

export function filasDeInsights(json: unknown): Fila[] {
  const data = (json as { data?: FilaInsights[] })?.data ?? [];
  return sumarPorDia(data.flatMap((d) => {
    const fecha = String(d.date_start).slice(0, 10);
    return ([["gasto", d.spend == null ? null : num(d.spend)], ["leads", suma(d.actions, "lead")], ["thru", suma(d.video_thruplay_watched_actions)]] as const)
      .filter(([, v]) => v !== null).map(([clave, valor]) => ({ clave, fecha, valor: valor as number }));
  }));
}

export const metaToken: Conector = {
  async probar(token) {
    const r = await pedir(`${GRAPH}/me?fields=id`, init(token), QUIEN, QUE);
    return r.ok ? { ok: true } : r;
  },
  async leer(token, desde, hasta) {
    // shortcut: se usa la primera cuenta publicitaria del token; si hay varias, habrá que elegirla en Conexiones
    const cuentas = (await pedirOLanzar(`${GRAPH}/me/adaccounts?fields=id&limit=1`, init(token), QUIEN, QUE)) as { data?: { id: string }[] };
    const cuenta = cuentas?.data?.[0]?.id;
    if (!cuenta) throw new ErrorUsuario("El token de Meta no tiene ninguna cuenta publicitaria");
    const q = new URLSearchParams({
      level: "account", time_increment: "1", limit: "100",
      fields: "spend,actions,video_thruplay_watched_actions", time_range: JSON.stringify({ since: desde, until: hasta }),
    });
    return filasDeInsights(await pedirOLanzar(`${GRAPH}/${encodeURIComponent(cuenta)}/insights?${q}`, init(token), QUIEN, QUE));
  },
};
