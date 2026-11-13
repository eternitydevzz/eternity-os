import { timingSafeEqual } from "node:crypto";
import { actualizarTodo } from "@/lib/conexiones/actualizar";

// Tarea diaria (Vercel Cron, vercel.json): ayer y hoy, sin usuario, con la clave secreta. Exige Authorization: Bearer <CRON_SECRET>.
export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  const llega = Buffer.from(request.headers.get("authorization") ?? "");
  const espera = Buffer.from(`Bearer ${secreto}`);
  if (!secreto || llega.length !== espera.length || !timingSafeEqual(llega, espera)) return Response.json({ error: "No autorizado" }, { status: 401 });
  try {
    return Response.json(await actualizarTodo(2));
  } catch (e) {
    console.error("[cron métricas]", e);
    return Response.json({ error: "No se pudieron actualizar las métricas" }, { status: 500 });
  }
}
