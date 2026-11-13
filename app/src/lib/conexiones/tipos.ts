import "server-only";
import { ErrorUsuario } from "@/lib/resultado";

// contracts/servidor-y-conexiones.md
export type Fila = { clave: string; fecha: string; valor: number }; // fecha AAAA-MM-DD
export type Prueba = { ok: true } | { ok: false; error: string };
export type Conector = {
  probar(secreto: string): Promise<Prueba>;
  leer?(secreto: string, desde: string, hasta: string): Promise<Fila[]>; // sin leer = solo se guarda y se prueba
};
export type ClaveConexion = "dash" | "meta" | "claude" | "gpt";

// Una petición a un servicio de fuera. Nunca lanza: un 401, un 500 o un corte vuelven como { ok: false, error }.
// `quien` y `que` van con artículo: «El dashboard» rechazó «el token».
export async function pedir(url: string, init: RequestInit, quien: string, que: string): Promise<{ ok: true; json: unknown } | { ok: false; error: string }> {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000), cache: "no-store" });
    if (r.status === 401 || r.status === 403) return { ok: false, error: `${quien} rechazó ${que} (${r.status})` };
    if (!r.ok) return { ok: false, error: `${quien} respondió con un error (${r.status})` };
    const texto = await r.text();
    // El MCP puede contestar como eventos («data: {…}»): vale el último
    const datos = r.headers.get("content-type")?.includes("text/event-stream")
      ? texto.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).pop() ?? ""
      : texto;
    return { ok: true, json: datos ? JSON.parse(datos) : null };
  } catch (e) {
    console.error(`[conexiones] ${quien}:`, e);
    return { ok: false, error: `${quien} no responde. Inténtalo más tarde.` };
  }
}

// Para `leer`: lo mismo, pero el error se lanza como ErrorUsuario (actualizar lo recoge en `errores`)
export async function pedirOLanzar(url: string, init: RequestInit, quien: string, que: string): Promise<unknown> {
  const r = await pedir(url, init, quien, que);
  if (!r.ok) throw new ErrorUsuario(r.error);
  return r.json;
}

// Días AAAA-MM-DD entre dos fechas, las dos incluidas
export function diasEntre(desde: string, hasta: string): string[] {
  const xs: string[] = [];
  for (let d = new Date(desde + "T12:00:00Z"); d.toISOString().slice(0, 10) <= hasta; d.setUTCDate(d.getUTCDate() + 1)) xs.push(d.toISOString().slice(0, 10));
  return xs;
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);
// Suma por día de varias filas (Windsor y Meta pueden dar una fila por cuenta o campaña)
export function sumarPorDia(filas: Fila[]): Fila[] {
  const m = new Map<string, Fila>();
  for (const f of filas) {
    if (!Number.isFinite(f.valor)) continue;
    const k = f.clave + "|" + f.fecha;
    const a = m.get(k);
    m.set(k, a ? { ...a, valor: a.valor + f.valor } : f);
  }
  return [...m.values()];
}
export { num };
