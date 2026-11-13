import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ErrorUsuario } from "@/lib/resultado";
import type { Fila } from "@/lib/conexiones/tipos";

// Lo que el servidor guardaría en la base: los tests miran si se llegó a escribir
let guardado = false;
let filasGuardadas: unknown[] = [];
vi.mock("@/lib/supabase/admin", () => {
  const tabla = () => ({
    upsert: async (x: unknown) => { guardado = true; filasGuardadas = filasGuardadas.concat(x); return { error: null }; },
    update: () => ({ eq: async () => ({ error: null }) }),
    select: () => ({ gte: () => ({ lt: async () => ({ data: [], error: null }) }) }),
  });
  return { admin: () => ({ from: tabla }) };
});
vi.mock("@/lib/sesion", () => {
  const yo = { id: "u1", clave: "C", nombre: "Cristian", rol: "", foto_url: null, es_admin: true };
  return { sesion: async () => yo, soloAdmin: async () => yo };
});
vi.mock("@/lib/supabase/servidor", () => ({
  servidor: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { email: "info@eternity.llc" } } }),
      signInWithPassword: async ({ password }: { password: string }) => ({ error: password === "buena" ? null : { status: 400 } }),
      updateUser: async () => ({ error: null }),
    },
  }),
}));

const { dash } = await import("@/lib/conexiones/dash");
const { actualizar } = await import("@/lib/conexiones/actualizar");
const { conectar, apuntarMetrica } = await import("@/app/(panel)/admin/acciones");
const { cambiarContrasena } = await import("@/app/(panel)/perfil/acciones");

const simularRespuesta = (status: number, cuerpo: unknown = {}) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } })));
const conectorRoto = { leer: async (): Promise<Fila[]> => { throw new ErrorUsuario("sin respuesta"); } };
const conectorCon = (filas: Fila[]) => ({ leer: async () => filas });

beforeEach(() => { guardado = false; filasGuardadas = []; });
afterEach(() => vi.unstubAllGlobals());

test("un 401 se devuelve como error, sin excepción", async () => {
  simularRespuesta(401);
  expect(await dash.probar("malo")).toEqual({ ok: false, error: "El dashboard rechazó el token (401)" });
});
test("dash.leer entiende la respuesta real del MCP (funnel como texto JSON; coge noShow, no la tasa)", async () => {
  // Misma forma que devolvió el dashboard el 13 nov (HTTP 200, application/json), recortada y sin el token
  const funnel = { pantalla: "KPIs → Funnel", proyecto: "Maestria", facturacion: 0, ventas: 0, llamadas: 122, citasHechas: 0, agendados: 19, noShow: 2,
    tasas: { leadAgendado: 28.8, noShow: 18.2 }, serie: { leads: [{ dia: "12/11", valor: 11 }] } };
  simularRespuesta(200, { result: { content: [{ type: "text", text: JSON.stringify(funnel, null, 2) }] }, jsonrpc: "2.0", id: 1 });
  expect(await dash.leer!("x", "2026-11-12", "2026-11-12")).toEqual([
    { clave: "llam", fecha: "2026-11-12", valor: 122 }, { clave: "agendas", fecha: "2026-11-12", valor: 19 },
    { clave: "cierres", fecha: "2026-11-12", valor: 0 }, { clave: "fact", fecha: "2026-11-12", valor: 0 },
    { clave: "noshow", fecha: "2026-11-12", valor: 2 },
  ]);
});
test("un corte de red se devuelve como error, sin excepción", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
  expect((await dash.probar("x")).ok).toBe(false);
});
test("conectar con una clave que no pasa la prueba no guarda nada", async () => {
  simularRespuesta(401);
  expect((await conectar("dash", null, "malo")).ok).toBe(false);
  expect(guardado).toBe(false);
});
test("si un conector falla, se guardan los demás y se apunta el error", async () => {
  const r = await actualizar({ dash: conectorRoto, meta: conectorCon([{ clave: "gasto", fecha: "2026-11-12", valor: 150 }]) }, 1);
  expect(r).toEqual({ filas: 1, errores: ["dash: sin respuesta"] });
  expect(filasGuardadas).toEqual([{ clave: "gasto", fecha: "2026-11-12", valor: 150, fuente: "meta" }]);
});
test("apuntar a mano rechaza una métrica que es un cociente", async () =>
  expect((await apuntarMetrica("cpl", "2026-11-12", 3)).ok).toBe(false));
test("cambiar la contraseña con la actual mal da error", async () =>
  expect(await cambiarContrasena("mala", "NuevaClave2026")).toEqual({ ok: false, error: "La contraseña actual no es correcta" }));
test("la contraseña nueva tiene que tener 8 o más", async () =>
  expect((await cambiarContrasena("buena", "corta")).ok).toBe(false));

const { filasDeWindsor } = await import("@/lib/conexiones/meta-windsor");
const { filasDeInsights } = await import("@/lib/conexiones/meta-token");
test("Windsor: suma por día las filas de varias campañas", () =>
  expect(filasDeWindsor({ data: [
    { date: "2026-11-12", spend: 10.5, actions_lead: 2, video_thruplay_watched_actions_video_view: 100 },
    { date: "2026-11-12", spend: "4.5", actions_lead: null },
  ] })).toEqual([
    { clave: "gasto", fecha: "2026-11-12", valor: 15 }, { clave: "leads", fecha: "2026-11-12", valor: 2 }, { clave: "thru", fecha: "2026-11-12", valor: 100 },
  ]));
test("Meta: de insights saca gasto, leads (action_type lead) y ThruPlays", () =>
  expect(filasDeInsights({ data: [{
    date_start: "2026-11-12", spend: "20.10",
    actions: [{ action_type: "lead", value: "3" }, { action_type: "link_click", value: "40" }],
    video_thruplay_watched_actions: [{ action_type: "video_view", value: "250" }],
  }] })).toEqual([
    { clave: "gasto", fecha: "2026-11-12", valor: 20.1 }, { clave: "leads", fecha: "2026-11-12", valor: 3 }, { clave: "thru", fecha: "2026-11-12", valor: 250 },
  ]));
