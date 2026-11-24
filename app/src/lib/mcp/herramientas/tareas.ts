import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";
import { ErrorMcp, ok, seguroMcp } from "../comun";

const DEP = z.enum(["mk", "ve", "de", "fu"]).describe("Departamento: mk Marketing, ve Ventas, de IA/Desarrollo, fu Fulfillment");
const ESTADO = z.enum(["pendiente", "curso", "hecho"]).describe("pendiente = Por hacer, curso = En curso, hecho = Hecho");
const CLAVE = z.string().regex(/^[A-Z]$/).describe("Clave de una persona (C Cristian, J José, T Thiago…; ver listar_personas)");
const DIA = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Fecha AAAA-MM-DD");

// Tareas: listar, crear y borrar (Fase 1 del MCP). Lo que se escribe queda a nombre de `yo`.
export function herramientasTareas(s: McpServer, yo: Perfil) {
  s.registerTool("listar_tareas", {
    description: "Lista tareas de la app con filtros opcionales. Devuelve id (M12, V3…), título, departamento, estado, responsables, prioridad (1 alta, 3 baja), fecha y más.",
    inputSchema: {
      departamento: DEP.optional(), estado: ESTADO.optional(), responsable: CLAVE.optional(),
      lanzamiento_id: z.string().uuid().optional().describe("Solo las de este lanzamiento"),
      texto: z.string().max(80).optional().describe("Busca en el título"),
      limite: z.number().int().min(1).max(500).default(100),
    },
    annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("listar_tareas", async () => {
    let q = admin().from("tareas").select("*").order("actualizado_en", { ascending: false }).limit(a.limite);
    if (a.departamento) q = q.eq("departamento", a.departamento);
    if (a.estado) q = q.eq("estado", a.estado);
    if (a.responsable) q = q.contains("responsables", [a.responsable]);
    if (a.lanzamiento_id) q = q.eq("lanzamiento_id", a.lanzamiento_id);
    if (a.texto) q = q.ilike("titulo", `%${a.texto.replace(/[%_,()]/g, " ")}%`);
    const { data, error } = await q;
    if (error) throw new ErrorMcp("No se pudieron leer las tareas.");
    return ok(data);
  }));

  s.registerTool("crear_tarea", {
    description: "Crea una tarea. La base le pone el código (M13, V4…). Si no dices responsables, eres tú.",
    inputSchema: {
      titulo: z.string().trim().min(1).max(200), departamento: DEP,
      responsables: z.array(CLAVE).min(1).optional(), prioridad: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
      fecha: DIA.optional(), estado: ESTADO.default("pendiente"), descripcion: z.string().max(5000).default(""),
      subarea: z.string().max(60).default(""), lanzamiento_id: z.string().uuid().optional(),
    },
  }, (a) => seguroMcp("crear_tarea", async () => {
    const base = admin();
    const { data, error } = await base.rpc("crear_tarea", { t: {
      titulo: a.titulo, departamento: a.departamento, subarea: a.subarea, responsables: a.responsables ?? [yo.clave],
      prioridad: a.prioridad, fecha: a.fecha ?? null, estado: a.estado, descripcion: a.descripcion, bloqueo: "", repeticion: "",
      lanzamiento_id: a.lanzamiento_id ?? null, subtareas: [], adjuntos: [],
    } });
    if (error || !data) throw new ErrorMcp("No se pudo crear la tarea (¿responsables o lanzamiento existen?).");
    await base.from("tarea_actividad").insert({ tarea_id: data.id, autor: yo.clave, tipo: "registro", texto: "creó la tarea (con Claude)" });
    return ok(data);
  }));

  s.registerTool("borrar_tarea", {
    description: "Borra una o varias tareas por su código (con sus comentarios). No se puede deshacer: confirma con el usuario antes.",
    inputSchema: { ids: z.array(z.string().regex(/^[MVDF]\d+$/)).min(1).max(200) },
    annotations: { destructiveHint: true },
  }, (a) => seguroMcp("borrar_tarea", async () => {
    const { data, error } = await admin().from("tareas").delete().in("id", a.ids).select("id, titulo");
    if (error) throw new ErrorMcp("No se pudieron borrar las tareas.");
    return ok({ borradas: data, no_encontradas: a.ids.filter((id) => !data.some((t) => t.id === id)) });
  }));
}
