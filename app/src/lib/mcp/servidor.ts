import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Perfil } from "@/lib/tipos";
import { herramientasTareas } from "./herramientas/tareas";

// Un servidor MCP por petición (sin estado), con las herramientas a nombre de quien es dueño de la clave
export function crearServidor(yo: Perfil): McpServer {
  const s = new McpServer({ name: "eternity-os", version: "1.0.0" }, {
    instructions: `Eternity OS, la app de gestión del equipo. Estás conectado como ${yo.nombre} (clave ${yo.clave}, administrador): todo lo que hagas queda a su nombre. Antes de borrar algo, confírmalo con el usuario.`,
  });
  herramientasTareas(s, yo);
  return s;
}
