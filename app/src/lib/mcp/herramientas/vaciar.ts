import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";
import { ErrorMcp, ok, seguroMcp } from "../comun";
import { PROPIOS, TIPOS, type TipoMcp } from "../esquemas";

// Vaciar una sección entera (Cristian, 24 nov: «también vaciar secciones enteras»). Pide escribir «BORRAR TODO».
// shortcut: los archivos subidos (flyers, adjuntos) se quedan en el almacén; borrarlos si ocupa mucho.
const TABLAS = { tareas: "id", mensajes: "id", notificaciones: "id", claves: "id", metricas: "fecha" } as const;
const SECCION = z.enum([...(Object.keys(TABLAS) as (keyof typeof TABLAS)[]), ...TIPOS])
  .describe("tareas (todas, con comentarios), mensajes (todo el chat), notificaciones, claves (contraseñas de Recursos), metricas (métricas diarias) o un tipo de elemento (landing, pieza, documento…; los de cada persona solo se vacían los tuyos)");

export function herramientasVaciar(s: McpServer, yo: Perfil) {
  s.registerTool("vaciar_seccion", {
    description: "BORRA TODO lo de una sección. No se puede deshacer. Úsalo solo si el usuario lo pide expresamente y lo ha confirmado.",
    inputSchema: { seccion: SECCION, confirmacion: z.literal("BORRAR TODO").describe("Escribe exactamente BORRAR TODO") },
    annotations: { destructiveHint: true },
  }, (a) => seguroMcp("vaciar_seccion", async () => {
    const base = admin();
    let n: number | null;
    if (a.seccion in TABLAS) {
      const tabla = a.seccion === "metricas" ? "metricas_dia" : a.seccion;
      const col = TABLAS[a.seccion as keyof typeof TABLAS];
      // Supabase exige un filtro para borrar: «columna no vacía» las abarca todas
      const { count, error } = await base.from(tabla).delete({ count: "exact" }).not(col, "is", null);
      if (error) throw new ErrorMcp(`No se pudo vaciar ${a.seccion}.`);
      n = count;
    } else {
      const tipo = a.seccion as TipoMcp;
      let q = base.from("elementos").delete({ count: "exact" }).eq("tipo", tipo);
      q = PROPIOS.includes(tipo) ? q.eq("propietario", yo.id) : q.is("propietario", null);
      const { count, error } = await q;
      if (error) throw new ErrorMcp(`No se pudo vaciar ${tipo}.`);
      n = count;
    }
    return ok({ seccion: a.seccion, borrados: n });
  }));
}
