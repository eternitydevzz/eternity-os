import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";
import { comprobarPersonas, ErrorMcp, ok, seguroMcp } from "../comun";
import { CLAVE, DEP, DIA } from "../esquemas";

const ESTADO = z.enum(["pendiente", "curso", "hecho"]).describe("pendiente = Por hacer, curso = En curso, hecho = Hecho");
const ID = z.string().regex(/^[MVDF]\d+$/).describe("Código de la tarea (M12, V3…)");
const PRIORIDAD = z.union([z.literal(1), z.literal(2), z.literal(3)]).describe("1 alta, 2 media, 3 baja");

// Tareas: listar, ver, crear, cambiar, comentar y borrar. Lo que se escribe queda a nombre de `yo`.
export function herramientasTareas(s: McpServer, yo: Perfil) {
  const apuntar = (id: string, tipo: "registro" | "comentario", texto: string) =>
    admin().from("tarea_actividad").insert({ tarea_id: id, autor: yo.clave, tipo, texto });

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
      responsables: z.array(CLAVE).min(1).optional(), prioridad: PRIORIDAD.default(2),
      fecha: DIA.optional(), estado: ESTADO.default("pendiente"), descripcion: z.string().max(5000).default(""),
      subarea: z.string().max(60).default(""), lanzamiento_id: z.string().uuid().optional(),
    },
  }, (a) => seguroMcp("crear_tarea", async () => {
    await comprobarPersonas(a.responsables ?? []);
    const base = admin();
    const { data, error } = await base.rpc("crear_tarea", { t: {
      titulo: a.titulo, departamento: a.departamento, subarea: a.subarea, responsables: a.responsables ?? [yo.clave],
      prioridad: a.prioridad, fecha: a.fecha ?? null, estado: a.estado, descripcion: a.descripcion, bloqueo: "", repeticion: "",
      lanzamiento_id: a.lanzamiento_id ?? null, subtareas: [], adjuntos: [],
    } });
    if (error || !data) throw new ErrorMcp("No se pudo crear la tarea (¿responsables o lanzamiento existen?).");
    await apuntar(data.id, "registro", "creó la tarea (con Claude)");
    return ok(data);
  }));

  s.registerTool("borrar_tarea", {
    description: "Borra una o varias tareas por su código (con sus comentarios). No se puede deshacer: confirma con el usuario antes.",
    inputSchema: { ids: z.array(ID).min(1).max(200) },
    annotations: { destructiveHint: true },
  }, (a) => seguroMcp("borrar_tarea", async () => {
    const { data, error } = await admin().from("tareas").delete().in("id", a.ids).select("id, titulo");
    if (error) throw new ErrorMcp("No se pudieron borrar las tareas.");
    return ok({ borradas: data, no_encontradas: a.ids.filter((id) => !data.some((t) => t.id === id)) });
  }));

  s.registerTool("ver_tarea", {
    description: "Una tarea con todo (subtareas, adjuntos…) y su actividad (comentarios y cambios, del más antiguo al más nuevo).",
    inputSchema: { id: ID }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("ver_tarea", async () => {
    const base = admin();
    const [{ data: t, error }, { data: actividad }] = await Promise.all([
      base.from("tareas").select("*").eq("id", a.id).maybeSingle(),
      base.from("tarea_actividad").select("autor, tipo, texto, creado_en").eq("tarea_id", a.id).order("creado_en"),
    ]);
    if (error) throw new ErrorMcp("No se pudo leer la tarea.");
    if (!t) throw new ErrorMcp(`No existe la tarea ${a.id}.`);
    return ok({ ...t, actividad });
  }));

  s.registerTool("cambiar_tarea", {
    description: "Cambia los campos que mandes de una tarea (estado, responsables, fecha, subtareas…). Queda apuntado en su actividad.",
    inputSchema: {
      id: ID,
      cambios: z.object({
        titulo: z.string().trim().min(1).max(200), estado: ESTADO, prioridad: PRIORIDAD, responsables: z.array(CLAVE).min(1),
        fecha: DIA.nullable(), descripcion: z.string().max(5000), bloqueo: z.string().max(500).describe("motivo del bloqueo; vacío = no bloqueada"),
        subarea: z.string().max(60), repeticion: z.string().max(40), lanzamiento_id: z.string().uuid().nullable(),
        subtareas: z.array(z.object({ n: z.string().min(1).max(300), hecha: z.boolean() })).describe("lista completa (sustituye a la anterior)"),
        adjuntos: z.array(z.object({ nombre: z.string().max(200), url: z.string().max(2000) })).describe("lista completa; url https o ruta adjuntos/…"),
        orden: z.number().int().nullable(),
      }).partial().refine((c) => Object.keys(c).length > 0, "Manda al menos un cambio"),
    },
  }, (a) => seguroMcp("cambiar_tarea", async () => {
    await comprobarPersonas(a.cambios.responsables ?? []);
    const { data, error } = await admin().from("tareas").update(a.cambios).eq("id", a.id).select("*").maybeSingle();
    if (error) throw new ErrorMcp("No se pudo cambiar la tarea (¿responsables o lanzamiento existen?).");
    if (!data) throw new ErrorMcp(`No existe la tarea ${a.id}.`);
    await apuntar(a.id, "registro", `cambió ${Object.keys(a.cambios).join(", ")} (con Claude)`);
    return ok(data);
  }));

  s.registerTool("comentar_tarea", {
    description: "Añade un comentario a una tarea a tu nombre.",
    inputSchema: { id: ID, texto: z.string().trim().min(1).max(4000) },
  }, (a) => seguroMcp("comentar_tarea", async () => {
    const { data, error } = await apuntar(a.id, "comentario", a.texto).select("id, creado_en").single();
    if (error) throw new ErrorMcp(`No se pudo comentar (¿existe la tarea ${a.id}?).`);
    return ok(data);
  }));
}
