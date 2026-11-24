import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CANALES } from "@/lib/constantes";
import { crearPersonaBase } from "@/lib/personas";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";
import { ErrorMcp, ok, seguroMcp } from "../comun";
import { CLAVE } from "../esquemas";

const GRUPOS = CANALES.map(([c]) => c);
const CANAL = z.string().describe(`Canal: ${GRUPOS.join(", ")} (de todos) o un privado «dm:X-Y» con las dos claves en orden alfabético, p. ej. dm:C-J`);

// Personas del equipo y chat. Los mensajes salen a nombre de `yo`.
export function herramientasEquipo(s: McpServer, yo: Perfil) {
  // Un canal se puede usar si es de todos o si es un privado mío (como las reglas de la base)
  const canalMio = (c: string) => GRUPOS.includes(c) || (/^dm:[A-Z]-[A-Z]$/.test(c) && c.slice(3).split("-").includes(yo.clave));

  s.registerTool("listar_personas", {
    description: "Las personas del equipo: clave (C, J, T, O…), nombre, rol y si es administrador.", annotations: { readOnlyHint: true },
  }, () => seguroMcp("listar_personas", async () => {
    const { data, error } = await admin().from("perfiles").select("clave, nombre, rol, es_admin").order("clave");
    if (error) throw new ErrorMcp("No se pudo leer el equipo.");
    return ok(data);
  }));

  s.registerTool("crear_persona", {
    description: "Añade una persona al equipo: crea su cuenta (email + contraseña inicial, mínimo 8) y su perfil. Después entra en la app con su contraseña y la puede cambiar en su Perfil.",
    inputSchema: {
      nombre: z.string().trim().min(1).max(40), rol: z.string().max(40).default(""), email: z.string().email(),
      contrasena: z.string().min(8).max(200), es_admin: z.boolean().default(false),
    },
  }, (a) => seguroMcp("crear_persona", async () => ok(await crearPersonaBase(a))));

  s.registerTool("cambiar_persona", {
    description: "Cambia el nombre, el rol o si es administrador de una persona.",
    inputSchema: {
      clave: CLAVE,
      cambios: z.object({ nombre: z.string().trim().min(1).max(40), rol: z.string().max(40), es_admin: z.boolean() }).partial()
        .refine((c) => Object.keys(c).length > 0, "Manda al menos un cambio"),
    },
  }, (a) => seguroMcp("cambiar_persona", async () => {
    const base = admin();
    if (a.cambios.es_admin === false) {
      const { data: admins } = await base.from("perfiles").select("clave").eq("es_admin", true);
      if ((admins ?? []).every((p) => p.clave === a.clave)) throw new ErrorMcp("No se puede quitar el último administrador.");
    }
    const { data, error } = await base.from("perfiles").update(a.cambios).eq("clave", a.clave).select("clave, nombre, rol, es_admin").maybeSingle();
    if (error) throw new ErrorMcp("No se pudo cambiar la persona.");
    if (!data) throw new ErrorMcp(`No existe la persona ${a.clave}.`);
    return ok(data);
  }));

  s.registerTool("listar_mensajes", {
    description: "Los últimos mensajes de un canal del chat (del más antiguo al más nuevo).",
    inputSchema: { canal: CANAL, limite: z.number().int().min(1).max(500).default(50) }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("listar_mensajes", async () => {
    if (!canalMio(a.canal)) throw new ErrorMcp(`El canal ${a.canal} no existe o no es tuyo.`);
    const { data, error } = await admin().from("mensajes").select("id, autor, texto, responde_a, reacciones, creado_en")
      .eq("canal", a.canal).order("creado_en", { ascending: false }).limit(a.limite);
    if (error) throw new ErrorMcp("No se pudieron leer los mensajes.");
    return ok(data.reverse());
  }));

  s.registerTool("enviar_mensaje", {
    description: "Escribe un mensaje en un canal del chat a tu nombre (lo ven los demás al momento).",
    inputSchema: { canal: CANAL, texto: z.string().trim().min(1).max(4000), responde_a: z.string().uuid().optional().describe("id del mensaje al que responde (hilo)") },
  }, (a) => seguroMcp("enviar_mensaje", async () => {
    if (!canalMio(a.canal)) throw new ErrorMcp(`El canal ${a.canal} no existe o no es tuyo.`);
    const { data, error } = await admin().from("mensajes").insert({ canal: a.canal, autor: yo.clave, texto: a.texto, responde_a: a.responde_a ?? null })
      .select("id, canal, creado_en").single();
    if (error) throw new ErrorMcp("No se pudo enviar el mensaje.");
    return ok(data);
  }));
}
