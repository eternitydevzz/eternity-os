import "server-only";
import { ErrorUsuario } from "@/lib/resultado";
import { diasEntre, pedir, pedirOLanzar, type Conector, type Fila } from "@/lib/conexiones/tipos";

// MCP del dashboard de ventas (research.md I3). El secreto es el valor completo de la cabecera Authorization.
const URL_MCP = "https://dashboard.eternity.llc/api/mcp";
const QUIEN = "El dashboard", QUE = "el token";

// funnel → clave de métrica. citasHechas no se usa: «Asisten a la llamada» va a mano (Cristian, 13 nov 2026).
const CAMPOS: [campo: string, clave: string][] = [["llamadas", "llam"], ["agendados", "agendas"], ["ventas", "cierres"], ["facturacion", "fact"], ["noShow", "noshow"]];
export type Funnel = Record<string, unknown>;

export function filasDeFunnel(dia: string, f: Funnel): Fila[] {
  return CAMPOS.filter(([c]) => typeof f[c] === "number").map(([c, clave]) => ({ clave, fecha: dia, valor: f[c] as number }));
}

const init = (secreto: string, metodo: string, params: unknown): RequestInit => ({
  method: "POST",
  headers: { Authorization: secreto, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: metodo, params }),
});

// La respuesta de tools/call: structuredContent o el JSON del primer texto
function funnelDe(json: unknown): Funnel {
  const r = (json as { result?: { structuredContent?: Funnel; content?: { type: string; text?: string }[]; isError?: boolean }; error?: { message?: string } })?.result;
  if (!r || r.isError) throw new ErrorUsuario("El dashboard no devolvió el funnel");
  if (r.structuredContent) return r.structuredContent;
  const texto = r.content?.find((c) => c.type === "text")?.text;
  try {
    return JSON.parse(texto ?? "") as Funnel;
  } catch {
    throw new ErrorUsuario("El dashboard devolvió el funnel en un formato que no se entiende");
  }
}

export const dash: Conector = {
  async probar(secreto) {
    const r = await pedir(URL_MCP, init(secreto, "tools/list", {}), QUIEN, QUE);
    if (!r.ok) return r;
    return (r.json as { result?: unknown })?.result ? { ok: true } : { ok: false, error: "El dashboard respondió, pero no como un MCP" };
  },
  async leer(secreto, desde, hasta) {
    const filas: Fila[] = [];
    for (const dia of diasEntre(desde, hasta)) {
      const json = await pedirOLanzar(URL_MCP, init(secreto, "tools/call", {
        name: "funnel", arguments: { proyecto: "Maestria", periodo: "rango", desde: dia, hasta: dia },
      }), QUIEN, QUE);
      filas.push(...filasDeFunnel(dia, funnelDe(json)));
    }
    return filas;
  },
};
