// Corre en GitHub contra un Supabase local (sin Docker en el Mac). Crea sus propias cuentas de prueba.
import "../apoyo/solo-local"; // primero: se niega a correr contra la base real
import { beforeAll, expect, test } from "vitest";
import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const anonimo = createClient(url, publica, { auth: { persistSession: false } });
let cristian: SupabaseClient, jose: SupabaseClient, thiago: SupabaseClient;

async function cuenta(clave: "C" | "J" | "T", nombre: string, esAdmin: boolean) {
  const email = `prueba-${clave.toLowerCase()}-${randomBytes(4).toString("hex")}@eternity-os.test`;
  const contrasena = randomBytes(16).toString("hex");
  const { data, error } = await admin.auth.admin.createUser({ email, password: contrasena, email_confirm: true });
  if (error) throw error;
  await admin.from("perfiles").delete().eq("clave", clave);
  const { error: e2 } = await admin.from("perfiles").insert({ id: data.user.id, clave, nombre, es_admin: esAdmin });
  if (e2) throw e2;
  const c = createClient(url, publica, { auth: { persistSession: false } });
  const { error: e3 } = await c.auth.signInWithPassword({ email, password: contrasena });
  if (e3) throw e3;
  return { cliente: c, id: data.user.id };
}

beforeAll(async () => {
  const c = await cuenta("C", "Cristian", true);
  cristian = c.cliente;
  jose = (await cuenta("J", "José", false)).cliente;
  thiago = (await cuenta("T", "Thiago", false)).cliente;
  await admin.from("tareas").upsert({ id: "M1", titulo: "Grabar nuevos anuncios", departamento: "mk", responsables: ["J"] });
  await admin.from("mensajes").insert({ canal: "dm:C-J", autor: "C", texto: "Solo entre Cristian y José" });
  await admin.from("elementos").insert({ tipo: "nota_personal", datos: { t: "Nota de Cristian", color: "oro" }, propietario: c.id });
  await admin.from("elementos").insert({ tipo: "aviso", datos: { k: "semanal", on: false, titulo: "", txt: "", v: 1 } });
  await admin.from("claves").insert({ servicio: "Prueba", secreto_cifrado: "v1:xxxx", quien_ve: ["C"] });
  await admin.from("conexiones").upsert({ clave: "dash", secreto_cifrado: "v1:xxxx" });
});

test("sin sesión no se leen tareas", async () => expect((await anonimo.from("tareas").select()).data).toEqual([]));
test("Thiago no lee un directo de Cristian y José", async () =>
  expect((await thiago.from("mensajes").select().eq("canal", "dm:C-J")).data).toEqual([]));
test("José sí lee el directo de Cristian y José", async () =>
  expect((await jose.from("mensajes").select().eq("canal", "dm:C-J")).data).toHaveLength(1));
test("José no lee una nota personal de Cristian", async () =>
  expect((await jose.from("elementos").select().eq("tipo", "nota_personal")).data).toEqual([]));
test("nadie lee claves ni conexiones desde el navegador", async () => {
  expect((await cristian.from("claves").select()).data).toEqual([]);
  expect((await cristian.from("conexiones").select()).data).toEqual([]);
});
test("José no puede cambiar un aviso (solo el admin)", async () =>
  expect((await jose.from("elementos").update({ datos: {} }).eq("tipo", "aviso").select()).data).toEqual([]));
test("José no se puede hacer administrador", async () => {
  const { error } = await jose.from("perfiles").update({ es_admin: true }).eq("clave", "J");
  expect(error).not.toBeNull();
});
test("Thiago no escribe un mensaje como si fuera Cristian", async () => {
  const { error } = await thiago.from("mensajes").insert({ canal: "general", autor: "C", texto: "suplantación" });
  expect(error).not.toBeNull();
});
test("crear_tarea pone el siguiente código del departamento", async () => {
  const { data, error } = await jose.rpc("crear_tarea", { t: { titulo: "PRUEBA-1 tarea", departamento: "mk", responsables: ["J"] } });
  expect(error).toBeNull();
  expect(data.id).toBe("M2");
  await admin.from("tareas").delete().eq("id", "M2");
});
test("cambiar_datos mezcla solo los campos que llegan", async () => {
  const { data } = await admin.from("elementos").insert({ tipo: "sop", datos: { n: "SOP", d: "mk", pasos: [] } }).select().single();
  expect((await jose.rpc("cambiar_datos", { p_id: data.id, p_cambios: { n: "SOP nuevo" } })).error).toBeNull();
  expect((await admin.from("elementos").select("datos").eq("id", data.id).single()).data?.datos).toEqual({ n: "SOP nuevo", d: "mk", pasos: [] });
});
test("hecho_en se pone al pasar a hecho y se quita al salir", async () => {
  await jose.from("tareas").update({ estado: "hecho" }).eq("id", "M1");
  expect((await admin.from("tareas").select("hecho_en").eq("id", "M1").single()).data?.hecho_en).not.toBeNull();
  await jose.from("tareas").update({ estado: "curso" }).eq("id", "M1");
  expect((await admin.from("tareas").select("hecho_en").eq("id", "M1").single()).data?.hecho_en).toBeNull();
});
