import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";
import { comprobarPersonas, ErrorMcp, ok, seguroMcp } from "../comun";
import { DESCRIPCION_TIPOS, ESQUEMAS, PROPIOS, TIPOS, problemas, type TipoMcp } from "../esquemas";

const TIPO = z.enum(TIPOS).describe(DESCRIPCION_TIPOS);
const COLS = "id, tipo, datos, propietario, actualizado_en";
// Personas que nombra un elemento en su campo «q» (una clave o una lista; "" = sin asignar)
const quienes = (d: Record<string, unknown>) => [d.q].flat().filter((k): k is string => typeof k === "string" && k !== "");

// Todo lo que vive en la tabla elementos (landings, lanzamientos, piezas, documentos, SOPs, dailys…): un mismo juego de herramientas
export function herramientasElementos(s: McpServer, yo: Perfil) {
  // Los de equipo no tienen propietario; los propios (notas, foco…) son de quien usa la clave
  const dueno = (tipo: TipoMcp) => (PROPIOS.includes(tipo) ? yo.id : null);
  const leer = async (id: string) => {
    const { data, error } = await admin().from("elementos").select(COLS).eq("id", id).maybeSingle();
    if (error) throw new ErrorMcp("No se pudo leer el elemento.");
    if (!data || !TIPOS.includes(data.tipo) || (data.propietario && data.propietario !== yo.id)) throw new ErrorMcp(`No existe el elemento ${id}.`);
    return data as { id: string; tipo: TipoMcp; datos: Record<string, unknown>; propietario: string | null };
  };

  s.registerTool("campos_de_elemento", {
    description: "Devuelve los campos (JSON Schema) que lleva `datos` en un tipo de elemento. Úsalo antes de crear o cambiar uno.",
    inputSchema: { tipo: TIPO }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("campos_de_elemento", async () => ok(z.toJSONSchema(ESQUEMAS[a.tipo]))));

  s.registerTool("listar_elementos", {
    description: "Lista los elementos de un tipo (con su id y sus datos). Opcional: buscar texto en los datos.",
    inputSchema: { tipo: TIPO, buscar: z.string().max(80).optional(), limite: z.number().int().min(1).max(500).default(200) },
    annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("listar_elementos", async () => {
    let q = admin().from("elementos").select(COLS).eq("tipo", a.tipo).order("actualizado_en", { ascending: false }).limit(a.limite);
    q = PROPIOS.includes(a.tipo) ? q.eq("propietario", yo.id) : q.is("propietario", null);
    const { data, error } = await q;
    if (error) throw new ErrorMcp("No se pudieron leer los elementos.");
    const b = a.buscar?.toLowerCase();
    return ok(b ? data.filter((e) => JSON.stringify(e.datos).toLowerCase().includes(b)) : data);
  }));

  s.registerTool("ver_elemento", {
    description: "Devuelve un elemento por su id.", inputSchema: { id: z.string().uuid() }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("ver_elemento", async () => ok(await leer(a.id))));

  s.registerTool("crear_elemento", {
    description: "Crea un elemento de un tipo con sus datos completos (mira antes campos_de_elemento).",
    inputSchema: { tipo: TIPO, datos: z.record(z.string(), z.unknown()) },
  }, (a) => seguroMcp("crear_elemento", async () => {
    const v = ESQUEMAS[a.tipo].safeParse(a.datos);
    if (!v.success) throw new ErrorMcp(`Datos no válidos para ${a.tipo}: ${problemas(v.error)}`);
    await comprobarPersonas(quienes(v.data));
    const { data, error } = await admin().from("elementos").insert({ tipo: a.tipo, datos: v.data, propietario: dueno(a.tipo) }).select(COLS).single();
    if (error) throw new ErrorMcp("No se pudo crear el elemento.");
    return ok(data);
  }));

  s.registerTool("cambiar_elemento", {
    description: "Cambia solo los campos que mandes de un elemento (el resto se queda como está).",
    inputSchema: { id: z.string().uuid(), cambios: z.record(z.string(), z.unknown()) },
  }, (a) => seguroMcp("cambiar_elemento", async () => {
    const e = await leer(a.id);
    const v = ESQUEMAS[e.tipo].safeParse({ ...e.datos, ...a.cambios });
    if (!v.success) throw new ErrorMcp(`Cambios no válidos para ${e.tipo}: ${problemas(v.error)}`);
    await comprobarPersonas(quienes(v.data));
    const { error } = await admin().rpc("cambiar_datos", { p_id: a.id, p_cambios: a.cambios });
    if (error) throw new ErrorMcp("No se pudo guardar el cambio.");
    return ok(await leer(a.id));
  }));

  s.registerTool("borrar_elementos", {
    description: "Borra uno o varios elementos por su id. No se puede deshacer: confirma con el usuario antes.",
    inputSchema: { ids: z.array(z.string().uuid()).min(1).max(500) }, annotations: { destructiveHint: true },
  }, (a) => seguroMcp("borrar_elementos", async () => {
    // Solo los del equipo o los míos (las notas de otro no se tocan)
    const { data, error } = await admin().from("elementos").delete().in("id", a.ids).or(`propietario.is.null,propietario.eq.${yo.id}`).select("id, tipo");
    if (error) throw new ErrorMcp("No se pudieron borrar.");
    return ok({ borrados: data, no_encontrados: a.ids.filter((id) => !data.some((x) => x.id === id)) });
  }));
}
