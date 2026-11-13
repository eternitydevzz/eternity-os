import "server-only";
import { descifrar } from "@/lib/cifrado";
import { ErrorUsuario } from "@/lib/resultado";
import { admin } from "@/lib/supabase/admin";
import { claude } from "@/lib/conexiones/claude";
import { dash } from "@/lib/conexiones/dash";
import { gpt } from "@/lib/conexiones/gpt";
import { metaToken } from "@/lib/conexiones/meta-token";
import { metaWindsor } from "@/lib/conexiones/meta-windsor";
import { diasEntre, type ClaveConexion, type Conector, type Fila } from "@/lib/conexiones/tipos";

export const NOMBRES: Record<ClaveConexion, string> = { dash: "Dashboard de ventas", meta: "Meta Ads", claude: "Claude", gpt: "ChatGPT" };

export function conectorDe(clave: ClaveConexion, via: "windsor" | "token" | null): Conector {
  if (clave === "meta") return via === "token" ? metaToken : metaWindsor;
  return { dash, claude, gpt }[clave];
}

// Hoy y los días anteriores, en UTC (la tarea diaria corre a las 06:00 UTC)
export function rango(dias: number): [desde: string, hasta: string] {
  const hasta = new Date().toISOString().slice(0, 10);
  return [new Date(Date.now() - (dias - 1) * 864e5).toISOString().slice(0, 10), hasta];
}

const guardarFilas = async (filas: (Fila & { fuente: string })[]) => {
  if (!filas.length) return;
  const { error } = await admin().from("metricas_dia").upsert(filas, { onConflict: "clave,fecha" });
  if (error) throw new ErrorUsuario("No se pudieron guardar las métricas");
};

// Lee cada conector por separado: si uno falla, los demás se guardan igual y su error queda en su tarjeta
export async function actualizar(lectores: Partial<Record<ClaveConexion, { leer(desde: string, hasta: string): Promise<Fila[]> }>>, dias: number) {
  const [desde, hasta] = rango(dias);
  const errores: string[] = [];
  let filas = 0;
  await Promise.all(Object.entries(lectores).map(async ([clave, l]) => {
    try {
      const xs = await l.leer(desde, hasta);
      await guardarFilas(xs.map((f) => ({ ...f, fuente: clave })));
      filas += xs.length;
      await admin().from("conexiones").update({ ultimo_ok: new Date().toISOString(), ultimo_error: null }).eq("clave", clave);
    } catch (e) {
      const msj = e instanceof ErrorUsuario ? e.message : "fallo inesperado";
      if (!(e instanceof ErrorUsuario)) console.error(`[métricas] ${clave}:`, e);
      errores.push(`${clave}: ${msj}`);
      await admin().from("conexiones").update({ ultimo_error: msj }).eq("clave", clave);
    }
  }));
  return { filas, errores };
}

// «Tareas cerradas» (tcerr) de cada día, de tareas.hecho_en. Un día sin cerrar ninguna es un 0 de verdad.
async function tareasCerradas(dias: number): Promise<number> {
  const [desde, hasta] = rango(dias);
  const fin = new Date(new Date(hasta + "T00:00:00Z").getTime() + 864e5).toISOString();
  const { data, error } = await admin().from("tareas").select("hecho_en").gte("hecho_en", desde + "T00:00:00Z").lt("hecho_en", fin);
  if (error) throw new ErrorUsuario("No se pudieron contar las tareas cerradas");
  const filas = diasEntre(desde, hasta).map((fecha) => ({
    clave: "tcerr", fecha, fuente: "app",
    valor: (data ?? []).filter((t) => String(t.hecho_en).slice(0, 10) === fecha).length,
  }));
  await guardarFilas(filas);
  return filas.length;
}

// Todo: lee las conexiones guardadas que dan métricas (dash y meta) y las tareas cerradas. Lo usan «Actualizar ahora» y la tarea diaria.
export async function actualizarTodo(dias: number) {
  const { data, error } = await admin().from("conexiones").select("clave, via, secreto_cifrado").in("clave", ["dash", "meta"]);
  if (error) throw new ErrorUsuario("No se pudieron leer las conexiones");
  const lectores: Partial<Record<ClaveConexion, { leer(desde: string, hasta: string): Promise<Fila[]> }>> = {};
  for (const c of data ?? []) {
    const clave = c.clave as ClaveConexion;
    const conector = conectorDe(clave, c.via);
    if (!c.secreto_cifrado || !conector.leer) continue;
    lectores[clave] = { leer: (a, b) => conector.leer!(descifrar(c.secreto_cifrado, `la clave de ${NOMBRES[clave]}`), a, b) };
  }
  const r = await actualizar(lectores, dias);
  try {
    r.filas += await tareasCerradas(dias);
  } catch (e) {
    r.errores.push(`tareas: ${e instanceof ErrorUsuario ? e.message : "fallo inesperado"}`);
  }
  return r;
}
