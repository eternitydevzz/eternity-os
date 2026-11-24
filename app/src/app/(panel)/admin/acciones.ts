"use server";

import { cifrar, descifrar } from "@/lib/cifrado";
import { COCIENTES, METRICAS } from "@/lib/constantes";
import { actualizarTodo, conectorDe, NOMBRES } from "@/lib/conexiones/actualizar";
import type { ClaveConexion } from "@/lib/conexiones/tipos";
import { claveLibre } from "@/lib/formato";
import { claveNueva, resumenDe } from "@/lib/mcp/clave";
import { ErrorUsuario, seguro, type Resultado } from "@/lib/resultado";
import { soloAdmin } from "@/lib/sesion";
import { admin } from "@/lib/supabase/admin";
import type { ClavePersona } from "@/lib/tipos";

// contracts/servidor-y-conexiones.md · Conexiones. Todas soloAdmin. Nunca devuelven el secreto.
type Via = "windsor" | "token" | null;
export type EstadoConexion = {
  clave: ClaveConexion; via: Via; conectada: boolean; conectado_por: ClavePersona | null;
  conectado_en: string | null; ultimo_ok: string | null; ultimo_error: string | null;
};
const CLAVES: ClaveConexion[] = ["dash", "meta", "claude", "gpt"];
const COLUMNAS = "clave, via, secreto_cifrado, conectado_por, conectado_en, ultimo_ok, ultimo_error";

type FilaConexion = { clave: ClaveConexion; via: Via; secreto_cifrado: string | null; conectado_por: ClavePersona | null; conectado_en: string | null; ultimo_ok: string | null; ultimo_error: string | null };
const estadoDe = (clave: ClaveConexion, f?: FilaConexion | null): EstadoConexion => ({
  clave, via: f?.via ?? null, conectada: !!f?.secreto_cifrado, conectado_por: f?.conectado_por ?? null,
  conectado_en: f?.conectado_en ?? null, ultimo_ok: f?.ultimo_ok ?? null, ultimo_error: f?.ultimo_error ?? null,
});
const comprobarClave = (clave: unknown): ClaveConexion => {
  if (!CLAVES.includes(clave as ClaveConexion)) throw new ErrorUsuario("Esa conexión no existe");
  return clave as ClaveConexion;
};
async function leerFila(clave: ClaveConexion) {
  const { data, error } = await admin().from("conexiones").select(COLUMNAS).eq("clave", clave).maybeSingle();
  if (error) throw new ErrorUsuario("No se pudo leer la conexión");
  return data as FilaConexion | null;
}

export async function estadoConexiones(): Promise<Resultado<EstadoConexion[]>> {
  return seguro(async () => {
    await soloAdmin();
    const { data, error } = await admin().from("conexiones").select(COLUMNAS);
    if (error) throw new ErrorUsuario("No se pudieron leer las conexiones");
    const filas = (data ?? []) as FilaConexion[];
    return CLAVES.map((k) => estadoDe(k, filas.find((f) => f.clave === k)));
  });
}

// Prueba la clave contra el servicio; si falla, no guarda nada
export async function conectar(clave: ClaveConexion, via: Via, secreto: string): Promise<Resultado<EstadoConexion>> {
  return seguro(async () => {
    const yo = await soloAdmin();
    const k = comprobarClave(clave);
    const v: Via = k === "meta" ? (via === "token" ? "token" : "windsor") : null;
    const s = typeof secreto === "string" ? secreto.trim() : "";
    if (s.length < 8) throw new ErrorUsuario("Pega la clave completa (mínimo 8 caracteres)");
    const prueba = await conectorDe(k, v).probar(s);
    if (!prueba.ok) throw new ErrorUsuario(prueba.error);
    const ahora = new Date().toISOString();
    const fila = { clave: k, via: v, secreto_cifrado: cifrar(s), conectado_por: yo.clave, conectado_en: ahora, ultimo_ok: ahora, ultimo_error: null };
    const { error } = await admin().from("conexiones").upsert(fila);
    if (error) throw new ErrorUsuario("No se pudo guardar la conexión");
    return estadoDe(k, fila);
  });
}

export async function probarConexion(clave: ClaveConexion): Promise<Resultado<null>> {
  return seguro(async () => {
    await soloAdmin();
    const k = comprobarClave(clave);
    const f = await leerFila(k);
    if (!f?.secreto_cifrado) throw new ErrorUsuario(`${NOMBRES[k]} no está conectado`);
    const prueba = await conectorDe(k, f.via).probar(descifrar(f.secreto_cifrado, `la clave de ${NOMBRES[k]}`));
    const ahora = new Date().toISOString();
    await admin().from("conexiones").update(prueba.ok ? { ultimo_ok: ahora, ultimo_error: null } : { ultimo_error: prueba.error }).eq("clave", k);
    if (!prueba.ok) throw new ErrorUsuario(prueba.error);
    return null;
  });
}

// Borra la fila entera (con ella, el secreto)
export async function desconectar(clave: ClaveConexion): Promise<Resultado<null>> {
  return seguro(async () => {
    await soloAdmin();
    const { error } = await admin().from("conexiones").delete().eq("clave", comprobarClave(clave));
    if (error) throw new ErrorUsuario("No se pudo desconectar");
    return null;
  });
}

export async function actualizarMetricas(dias: number): Promise<Resultado<{ filas: number; errores: string[] }>> {
  return seguro(async () => {
    await soloAdmin();
    if (!Number.isInteger(dias) || dias < 1 || dias > 60) throw new ErrorUsuario("Elige entre 1 y 60 días");
    return actualizarTodo(dias);
  });
}

// Fuente «manual». Gana el último que escribe (data-model.md).
export async function apuntarMetrica(clave: string, fecha: string, valor: number): Promise<Resultado<null>> {
  return seguro(async () => {
    await soloAdmin();
    if (!(clave in METRICAS) || clave in COCIENTES) throw new ErrorUsuario("Esa métrica no se apunta a mano (o se calcula sola)");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) throw new ErrorUsuario("Elige un día");
    if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) throw new ErrorUsuario("Escribe un número de 0 en adelante");
    const { error } = await admin().from("metricas_dia").upsert({ clave, fecha, valor, fuente: "manual" }, { onConflict: "clave,fecha" });
    if (error) throw new ErrorUsuario("No se pudo guardar");
    return null;
  });
}

// Añadir una persona al equipo (Cristian, 24 nov): crea su cuenta (email + contraseña inicial que escribe el admin)
// y su perfil con una clave libre. Si el perfil falla, se borra la cuenta para no dejar nada a medias.
export async function crearPersona(d: { nombre: string; rol: string; email: string; contrasena: string; es_admin: boolean }): Promise<Resultado<{ clave: ClavePersona }>> {
  return seguro(async () => {
    await soloAdmin();
    const nombre = String(d.nombre ?? "").trim().slice(0, 40);
    const rol = String(d.rol ?? "").trim().slice(0, 40);
    const email = String(d.email ?? "").trim().toLowerCase();
    const contrasena = String(d.contrasena ?? "");
    if (!nombre) throw new ErrorUsuario("Pon el nombre");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrorUsuario("Ese email no es válido");
    if (contrasena.length < 8) throw new ErrorUsuario("La contraseña tiene que tener al menos 8 caracteres");
    const base = admin();
    const { data: ps, error: e1 } = await base.from("perfiles").select("clave");
    if (e1) throw new ErrorUsuario("No se pudo leer el equipo");
    const clave = claveLibre(nombre, (ps ?? []).map((p) => p.clave as string));
    if (!clave) throw new ErrorUsuario("No quedan letras libres para una persona nueva");
    const { data: u, error: e2 } = await base.auth.admin.createUser({ email, password: contrasena, email_confirm: true });
    if (e2 || !u.user) throw new ErrorUsuario(/already|registered|exists/i.test(e2?.message ?? "") ? "Ya hay una cuenta con ese email" : "No se pudo crear la cuenta");
    const { error: e3 } = await base.from("perfiles").insert({ id: u.user.id, clave, nombre, rol, es_admin: !!d.es_admin });
    if (e3) {
      await base.auth.admin.deleteUser(u.user.id);
      throw new ErrorUsuario("No se pudo crear el perfil");
    }
    return { clave };
  });
}

// Clave del MCP de quien está en la app (Administración › Conexiones). La clave en claro solo sale al generarla.
export async function estadoClaveMcp(): Promise<Resultado<{ creada_en: string; usada_en: string | null } | null>> {
  return seguro(async () => {
    const yo = await soloAdmin();
    const { data, error } = await admin().from("claves_mcp").select("creada_en, usada_en").eq("perfil_id", yo.id).maybeSingle();
    if (error) throw new ErrorUsuario("No se pudo leer la clave");
    return data;
  });
}

// Genera una clave nueva (si había otra, deja de valer)
export async function generarClaveMcp(): Promise<Resultado<string>> {
  return seguro(async () => {
    const yo = await soloAdmin();
    const clave = claveNueva();
    const { error } = await admin().from("claves_mcp")
      .upsert({ perfil_id: yo.id, resumen: resumenDe(clave), creada_en: new Date().toISOString(), usada_en: null });
    if (error) throw new ErrorUsuario("No se pudo generar la clave");
    return clave;
  });
}

export async function quitarClaveMcp(): Promise<Resultado<null>> {
  return seguro(async () => {
    const yo = await soloAdmin();
    const { error } = await admin().from("claves_mcp").delete().eq("perfil_id", yo.id);
    if (error) throw new ErrorUsuario("No se pudo quitar la clave");
    return null;
  });
}
