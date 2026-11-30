import "server-only";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { puedeVer, quienVeAlGuardar } from "@/components/recursos/reglas";
import { cifrar, descifrar } from "@/lib/cifrado";
import { actualizarTodo } from "@/lib/conexiones/actualizar";
import { ordenClaves } from "@/lib/formato";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";
import { ErrorMcp, ok, seguroMcp } from "../comun";
import { CLAVE, DIA } from "../esquemas";

const CONEXION = z.enum(["dash", "meta", "claude", "gpt"]).describe("dash Dashboard de ventas, meta Meta Ads, claude API de Claude, gpt API de ChatGPT");

// Contraseñas de Recursos, conexiones y métricas. Cristian decidió (24 nov) que el MCP pueda leer contraseñas y secretos:
// lo que se lee queda en la conversación con Claude.
export function herramientasDatos(s: McpServer, yo: Perfil) {
  const todas = async () => {
    const { data, error } = await admin().from("perfiles").select("clave");
    if (error) throw new ErrorMcp("No se pudo leer el equipo.");
    return ordenClaves(data.map((p) => p.clave as string));
  };

  s.registerTool("listar_claves", {
    description: "Contraseñas guardadas en Recursos que puedes ver (servicio, usuario, quién la ve). Sin la contraseña: usa ver_clave.",
    annotations: { readOnlyHint: true },
  }, () => seguroMcp("listar_claves", async () => {
    const { data, error } = await admin().from("claves").select("id, servicio, usuario, quien_ve, actualizado_en, actualizado_por")
      .contains("quien_ve", [yo.clave]).order("servicio");
    if (error) throw new ErrorMcp("No se pudieron leer las contraseñas.");
    return ok(data);
  }));

  s.registerTool("ver_clave", {
    description: "Devuelve la contraseña de una entrada de Recursos (si estás en «quién la ve»). Quedará escrita en esta conversación.",
    inputSchema: { id: z.string().uuid() }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("ver_clave", async () => {
    const { data } = await admin().from("claves").select("servicio, usuario, secreto_cifrado, quien_ve").eq("id", a.id).maybeSingle();
    if (!data || !puedeVer(yo.clave, data.quien_ve)) throw new ErrorMcp("No existe esa contraseña o no la puedes ver.");
    return ok({ servicio: data.servicio, usuario: data.usuario, contrasena: descifrar(data.secreto_cifrado, "la contraseña") });
  }));

  s.registerTool("guardar_clave", {
    description: "Crea (sin id) o cambia (con id, solo si ya la ves) una contraseña de Recursos. Tú siempre estás en «quién la ve». Al cambiar, sin contrasena se deja la que había.",
    inputSchema: {
      id: z.string().uuid().optional(), servicio: z.string().trim().min(1).max(80), usuario: z.string().max(120).default(""),
      contrasena: z.string().min(1).max(500).optional(), quien_ve: z.array(CLAVE).default([]),
    },
  }, (a) => seguroMcp("guardar_clave", async () => {
    if (!a.id && !a.contrasena) throw new ErrorMcp("Para crear una contraseña hace falta la contraseña.");
    // Cambiar solo una que ya puedes ver: si no, al guardarla pasarías a verla (Cristian, 29 nov 2026)
    if (a.id) {
      const { data: hay } = await admin().from("claves").select("quien_ve").eq("id", a.id).maybeSingle();
      if (!hay || !puedeVer(yo.clave, hay.quien_ve)) throw new ErrorMcp("No existe esa contraseña o no la puedes ver.");
    }
    const fila = {
      servicio: a.servicio, usuario: a.usuario, quien_ve: quienVeAlGuardar(a.quien_ve, yo.clave, await todas()), actualizado_por: yo.clave,
      ...(a.contrasena ? { secreto_cifrado: cifrar(a.contrasena) } : {}),
    };
    const q = a.id ? admin().from("claves").update(fila).eq("id", a.id) : admin().from("claves").insert(fila);
    const { data, error } = await q.select("id, servicio, usuario, quien_ve").maybeSingle();
    if (error || !data) throw new ErrorMcp("No se pudo guardar la contraseña.");
    return ok(data);
  }));

  s.registerTool("borrar_claves", {
    description: "Borra contraseñas de Recursos por su id. No se puede deshacer: confirma con el usuario antes.",
    inputSchema: { ids: z.array(z.string().uuid()).min(1).max(200) }, annotations: { destructiveHint: true },
  }, (a) => seguroMcp("borrar_claves", async () => {
    const { data, error } = await admin().from("claves").delete().in("id", a.ids).select("id, servicio");
    if (error) throw new ErrorMcp("No se pudieron borrar.");
    return ok({ borradas: data });
  }));

  s.registerTool("estado_conexiones", {
    description: "Estado de las conexiones de Administración (Dashboard de ventas, Meta, Claude, GPT): si están conectadas, cuándo y el último error.",
    annotations: { readOnlyHint: true },
  }, () => seguroMcp("estado_conexiones", async () => {
    const { data, error } = await admin().from("conexiones").select("clave, via, conectado_por, conectado_en, ultimo_ok, ultimo_error, secreto_cifrado");
    if (error) throw new ErrorMcp("No se pudieron leer las conexiones.");
    return ok(data.map(({ secreto_cifrado, ...c }) => ({ ...c, conectada: !!secreto_cifrado })));
  }));

  s.registerTool("ver_secreto_conexion", {
    description: "Devuelve la clave o token guardado de una conexión. Quedará escrito en esta conversación.",
    inputSchema: { conexion: CONEXION }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("ver_secreto_conexion", async () => {
    const { data } = await admin().from("conexiones").select("via, secreto_cifrado").eq("clave", a.conexion).maybeSingle();
    if (!data?.secreto_cifrado) throw new ErrorMcp("Esa conexión no está conectada.");
    return ok({ conexion: a.conexion, via: data.via, secreto: descifrar(data.secreto_cifrado, "la clave de la conexión") });
  }));

  s.registerTool("leer_metricas", {
    description: "Métricas diarias guardadas (gasto, leads, ventas…) entre dos fechas. Opcional: solo algunas claves de métrica.",
    inputSchema: { desde: DIA, hasta: DIA, claves: z.array(z.string().max(40)).optional() }, annotations: { readOnlyHint: true },
  }, (a) => seguroMcp("leer_metricas", async () => {
    let q = admin().from("metricas_dia").select("clave, fecha, valor, fuente").gte("fecha", a.desde).lte("fecha", a.hasta).order("fecha");
    if (a.claves?.length) q = q.in("clave", a.claves);
    const { data, error } = await q;
    if (error) throw new ErrorMcp("No se pudieron leer las métricas.");
    return ok(data);
  }));

  s.registerTool("actualizar_metricas", {
    description: "Vuelve a traer las métricas de las conexiones (como «Actualizar ahora» de Administración) para los últimos días.",
    inputSchema: { dias: z.number().int().min(1).max(30).default(2) },
  }, (a) => seguroMcp("actualizar_metricas", async () => ok(await actualizarTodo(a.dias))));
}
