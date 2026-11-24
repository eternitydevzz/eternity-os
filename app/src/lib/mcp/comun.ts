import "server-only";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ErrorUsuario } from "@/lib/resultado";

// Respuestas de las herramientas: datos en JSON (Claude los lee bien) o un error claro en español
export const ok = (dato: unknown): CallToolResult => ({ content: [{ type: "text", text: JSON.stringify(dato, null, 1) }] });
export const fallo = (texto: string): CallToolResult => ({ isError: true, content: [{ type: "text", text: texto }] });

// Ejecuta la herramienta y convierte cualquier error en un fallo legible (sin detalles internos de la base)
export async function seguroMcp(nombre: string, fn: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await fn();
  } catch (e) {
    console.error(`[mcp ${nombre}]`, e);
    return fallo(e instanceof ErrorMcp || e instanceof ErrorUsuario ? e.message : `No se pudo hacer «${nombre}».`);
  }
}
export class ErrorMcp extends Error {}
