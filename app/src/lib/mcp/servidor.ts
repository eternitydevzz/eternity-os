import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Perfil } from "@/lib/tipos";
import { herramientasDatos } from "./herramientas/datos";
import { herramientasElementos } from "./herramientas/elementos";
import { herramientasEquipo } from "./herramientas/equipo";
import { herramientasTareas } from "./herramientas/tareas";
import { herramientasVaciar } from "./herramientas/vaciar";

// Un servidor MCP por petición (sin estado), con las herramientas a nombre de quien es dueño de la clave
export function crearServidor(yo: Perfil): McpServer {
  const s = new McpServer({ name: "eternity-os", version: "1.0.0" }, {
    instructions: `Eternity OS, la app de gestión del equipo. Estás conectado como ${yo.nombre} (clave ${yo.clave}, administrador): todo lo que hagas queda a su nombre. Antes de borrar algo, confírmalo con el usuario. Tareas en las herramientas *_tarea; personas y chat; contraseñas, conexiones y métricas; el resto de la app (landings, lanzamientos, piezas, documentos, SOPs, dailys, avisos…) son «elementos» (listar_elementos, crear_elemento…).`,
  });
  herramientasTareas(s, yo);
  herramientasElementos(s, yo);
  herramientasEquipo(s, yo);
  herramientasDatos(s, yo);
  herramientasVaciar(s, yo);
  return s;
}
