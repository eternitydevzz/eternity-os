"use server";
// Contraseñas guardadas (contracts/servidor-y-conexiones.md). La tabla `claves` no se puede leer ni escribir
// desde el navegador: todo pasa por aquí, que primero mira quién pide y si está en «Quién la ve».
// Nunca sale de aquí un secreto_cifrado; el texto solo sale por verClave.
import { puedeVer, quienVeAlGuardar } from "@/components/recursos/reglas";
import { cifrar, descifrar } from "@/lib/cifrado";
import { ErrorUsuario, seguro, type Resultado } from "@/lib/resultado";
import { ordenClaves } from "@/lib/formato";
import { sesion } from "@/lib/sesion";
import { admin } from "@/lib/supabase/admin";
import type { ClavePersona } from "@/lib/tipos";

export type ClaveLista = { id: string; servicio: string; usuario: string; quien_ve: ClavePersona[]; actualizado_en: string };

// Las personas que existen (para no guardar en «quién la ve» una clave inventada)
async function todasLasClaves(): Promise<ClavePersona[]> {
  const { data, error } = await admin().from("perfiles").select("clave");
  if (error) throw new ErrorUsuario("No se pudo leer el equipo");
  return ordenClaves((data ?? []).map((p) => p.clave as string));
}
const CAMPOS = "id, servicio, usuario, quien_ve, actualizado_en";
const SIN_ACCESO = "No tienes acceso a esta contraseña";

export async function listarClaves(): Promise<Resultado<ClaveLista[]>> {
  return seguro(async () => {
    const yo = await sesion();
    const { data, error } = await admin().from("claves").select(CAMPOS).contains("quien_ve", [yo.clave]).order("servicio");
    if (error) throw new Error(error.message);
    return data as ClaveLista[];
  });
}

export async function verClave(id: string): Promise<Resultado<string>> {
  return seguro(async () => {
    const yo = await sesion();
    const { data } = await admin().from("claves").select("secreto_cifrado, quien_ve").eq("id", id).maybeSingle();
    // Igual si no existe que si no la puedes ver: no se dice cuál de las dos
    if (!data || !puedeVer(yo.clave, data.quien_ve)) throw new ErrorUsuario(SIN_ACCESO);
    return descifrar(data.secreto_cifrado, "la contraseña");
  });
}

// Editar: solo quien esté en «Quién la ve» (al guardar, quien edita pasa a verla: un admin no puede colarse así).
// Borrar: esas personas o un admin, para limpiar una que ya nadie ve (Cristian, 29 nov 2026).
async function puedeCambiar(id: string, { borrar = false } = {}) {
  const yo = await sesion();
  const { data } = await admin().from("claves").select("quien_ve").eq("id", id).maybeSingle();
  if (!data || !(puedeVer(yo.clave, data.quien_ve) || (borrar && yo.es_admin))) throw new ErrorUsuario(SIN_ACCESO);
  return yo;
}

export async function guardarClave(d: { id?: string; servicio: string; usuario: string; secreto?: string; quien_ve: ClavePersona[] }): Promise<Resultado<ClaveLista>> {
  return seguro(async () => {
    const yo = d.id ? await puedeCambiar(d.id) : await sesion();
    const servicio = String(d.servicio ?? "").trim().slice(0, 80);
    const usuario = String(d.usuario ?? "").trim().slice(0, 120);
    const secreto = String(d.secreto ?? "");
    if (!servicio) throw new ErrorUsuario("Pon el nombre del servicio");
    if (!d.id && !secreto) throw new ErrorUsuario("Pon la contraseña");
    if (secreto.length > 500) throw new ErrorUsuario("La contraseña es demasiado larga");
    const fila = {
      servicio, usuario,
      quien_ve: quienVeAlGuardar(Array.isArray(d.quien_ve) ? d.quien_ve : [], yo.clave, await todasLasClaves()),
      actualizado_por: yo.clave,
      ...(secreto ? { secreto_cifrado: cifrar(secreto) } : {}), // vacío al editar = no se cambia
    };
    const q = d.id ? admin().from("claves").update(fila).eq("id", d.id) : admin().from("claves").insert(fila);
    const { data, error } = await q.select(CAMPOS).single();
    if (error || !data) throw new Error(error?.message ?? "sin fila");
    return data as ClaveLista;
  });
}

export async function borrarClave(id: string): Promise<Resultado<null>> {
  return seguro(async () => {
    await puedeCambiar(id, { borrar: true });
    const { error } = await admin().from("claves").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return null;
  });
}
