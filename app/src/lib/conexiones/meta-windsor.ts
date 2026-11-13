import "server-only";
import { num, pedir, pedirOLanzar, sumarPorDia, type Conector, type Fila } from "@/lib/conexiones/tipos";

// Meta Ads vía Windsor.ai. Comprobado en su documentación (windsor.ai/api-documentation y /data-field/facebook, 13 nov 2026):
// https://connectors.windsor.ai/facebook?api_key=…&date_from=…&date_to=…&fields=… devuelve { data: [ {…}, … ] }.
// SIN PROBAR con una clave real.
const BASE = "https://connectors.windsor.ai/facebook";
const QUIEN = "Windsor.ai", QUE = "la clave";
// campo de Windsor → clave de métrica
const CAMPOS: [campo: string, clave: string][] = [["spend", "gasto"], ["actions_lead", "leads"], ["video_thruplay_watched_actions_video_view", "thru"]];

const url = (secreto: string, desde: string, hasta: string, campos: string[]) =>
  `${BASE}?${new URLSearchParams({ api_key: secreto, date_from: desde, date_to: hasta, fields: ["date", ...campos].join(",") })}`;

export function filasDeWindsor(json: unknown): Fila[] {
  const data = (json as { data?: Record<string, unknown>[] })?.data ?? [];
  return sumarPorDia(data.flatMap((d) => CAMPOS.filter(([c]) => d[c] != null).map(([c, clave]) => ({ clave, fecha: String(d.date).slice(0, 10), valor: num(d[c]) }))));
}

export const metaWindsor: Conector = {
  async probar(secreto) {
    const ayer = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const r = await pedir(url(secreto, ayer, ayer, ["spend"]), {}, QUIEN, QUE);
    if (!r.ok) return r;
    return Array.isArray((r.json as { data?: unknown })?.data) ? { ok: true } : { ok: false, error: "Windsor.ai respondió, pero sin datos de Meta Ads" };
  },
  async leer(secreto, desde, hasta) {
    return filasDeWindsor(await pedirOLanzar(url(secreto, desde, hasta, CAMPOS.map(([c]) => c)), {}, QUIEN, QUE));
  },
};
