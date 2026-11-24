import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { perfilDeCabecera } from "@/lib/mcp/clave";
import { crearServidor } from "@/lib/mcp/servidor";

// MCP de Eternity OS (Claude Code): «Authorization: Bearer eos_…» con la clave que cada admin genera en Administración › Conexiones.
// Sin estado: cada petición monta su servidor y su transporte.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function atender(request: Request): Promise<Response> {
  const yo = await perfilDeCabecera(request.headers.get("authorization"));
  if (!yo) return Response.json({ error: "Clave del MCP no válida" }, { status: 401 });
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await crearServidor(yo).connect(transporte);
  return transporte.handleRequest(request);
}

export { atender as GET, atender as POST, atender as DELETE };
