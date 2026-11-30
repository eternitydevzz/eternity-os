// Corre en GitHub contra un Supabase local. Sin cuentas reales: se finge la sesión de cada persona
// (sesion() es lo único que dice quién pide) y las acciones van a la base con el cliente admin, como en la app.
import "../apoyo/solo-local"; // primero: se niega a correr contra la base real
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { randomBytes } from "node:crypto";
import type { Perfil } from "@/lib/tipos";

let yo: Perfil;
vi.mock("@/lib/sesion", () => ({ sesion: async () => yo, soloAdmin: async () => yo }));

const { admin: cliente } = await import("@/lib/supabase/admin");
const { borrarClave, guardarClave, listarClaves, verClave } = await import("@/lib/claves");

const perfil = (clave: Perfil["clave"], nombre: string, es_admin: boolean): Perfil =>
  ({ id: randomBytes(16).toString("hex"), clave, nombre, rol: "", foto_url: null, es_admin });
const CRISTIAN = perfil("C", "Cristian", true), JOSE = perfil("J", "José", false), THIAGO = perfil("T", "Thiago", false);
async function como<T>(p: Perfil, fn: () => Promise<T>) { yo = p; return fn(); }
const comoCristian = <T>(fn: () => Promise<T>) => como(CRISTIAN, fn);
const comoThiago = <T>(fn: () => Promise<T>) => como(THIAGO, fn);
const comoJose = <T>(fn: () => Promise<T>) => como(JOSE, fn);

const admin = cliente();
let id = "";

beforeAll(async () => {
  process.env.CLAVE_CIFRADO ??= randomBytes(32).toString("base64");
  const r = await comoCristian(() => guardarClave({ servicio: "PRUEBA-E Vercel", usuario: "dev@x", secreto: "S3creta!", quien_ve: ["C"] }));
  if (!r.ok) throw new Error(r.error);
  id = r.dato.id;
});
afterAll(async () => { await admin.from("claves").delete().like("servicio", "PRUEBA-E%"); });

test("Thiago no ve en la lista una clave solo de Cristian", async () => {
  const lista = await comoThiago(listarClaves);
  expect(lista.ok && lista.dato.filter((c) => c.id === id)).toEqual([]);
  expect(await comoThiago(() => verClave(id))).toEqual({ ok: false, error: "No tienes acceso a esta contraseña" });
});
test("en la base queda cifrada", async () => {
  const { data } = await admin.from("claves").select("secreto_cifrado").eq("id", id).single();
  expect(data?.secreto_cifrado).toMatch(/^v1:/);
  expect(data?.secreto_cifrado).not.toContain("S3creta!");
});
test("Cristian la recupera igual", async () => expect(await comoCristian(() => verClave(id))).toEqual({ ok: true, dato: "S3creta!" }));
test("la lista nunca trae el secreto", async () => {
  const lista = await comoCristian(listarClaves);
  expect(JSON.stringify(lista)).not.toContain("v1:");
  expect(lista.ok && lista.dato.find((c) => c.id === id)?.servicio).toBe("PRUEBA-E Vercel");
});
test("José no la cambia ni la borra; editar sin secreto no lo cambia", async () => {
  expect((await comoJose(() => guardarClave({ id, servicio: "PRUEBA-E x", usuario: "", quien_ve: ["J"] }))).ok).toBe(false);
  expect((await comoJose(() => borrarClave(id))).ok).toBe(false);
  const r = await comoCristian(() => guardarClave({ id, servicio: "PRUEBA-E Vercel 2", usuario: "dev@x", secreto: "", quien_ve: ["J"] }));
  expect(r.ok && r.dato.quien_ve).toEqual(["C", "J"]);
  expect(await comoJose(() => verClave(id))).toEqual({ ok: true, dato: "S3creta!" });
});
test("un admin que no la ve no la puede editar (pasaría a verla), pero sí borrar", async () => {
  const jordi = perfil("O", "Jordi", true);
  const otra = await comoCristian(() => guardarClave({ servicio: "PRUEBA-E solo C", usuario: "", secreto: "x1", quien_ve: ["C"] }));
  if (!otra.ok) throw new Error(otra.error);
  expect((await como(jordi, () => guardarClave({ id: otra.dato.id, servicio: "PRUEBA-E robo", usuario: "", quien_ve: ["O"] }))).ok).toBe(false);
  expect(await como(jordi, () => verClave(otra.dato.id))).toEqual({ ok: false, error: "No tienes acceso a esta contraseña" });
  expect(await como(jordi, () => borrarClave(otra.dato.id))).toEqual({ ok: true, dato: null });
});
test("Cristian la borra", async () => {
  expect(await comoCristian(() => borrarClave(id))).toEqual({ ok: true, dato: null });
  expect(await comoCristian(() => verClave(id))).toEqual({ ok: false, error: "No tienes acceso a esta contraseña" });
});
