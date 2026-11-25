"use server";

import { headers } from "next/headers";
import { ErrorUsuario, seguro, type Resultado } from "@/lib/resultado";
import { soloCristian } from "@/lib/sesion";
import { admin } from "@/lib/supabase/admin";
import type { ClavePersona } from "@/lib/tipos";

// Ficha «Acceso» de una persona (Administración › Personas). Todo solo para Cristian (soloCristian).
async function idDe(clave: ClavePersona) {
  if (typeof clave !== "string" || !/^[A-Z]$/.test(clave)) throw new ErrorUsuario("Esa persona no existe");
  const { data } = await admin().from("perfiles").select("id").eq("clave", clave).maybeSingle();
  if (!data) throw new ErrorUsuario("Esa persona no existe");
  return data.id as string;
}
async function emailDe(id: string) {
  const { data, error } = await admin().auth.admin.getUserById(id);
  if (error || !data.user?.email) throw new ErrorUsuario("No se pudo leer su cuenta");
  return data.user.email;
}

export async function accesoDe(clave: ClavePersona): Promise<Resultado<{ email: string }>> {
  return seguro(async () => {
    await soloCristian();
    return { email: await emailDe(await idDe(clave)) };
  });
}

export async function cambiarEmail(clave: ClavePersona, email: string): Promise<Resultado<null>> {
  return seguro(async () => {
    await soloCristian();
    const limpio = String(email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) throw new ErrorUsuario("Ese email no es válido");
    const { error } = await admin().auth.admin.updateUserById(await idDe(clave), { email: limpio, email_confirm: true });
    if (error) throw new ErrorUsuario(/already|registered|exists/i.test(error.message) ? "Ya hay otra cuenta con ese email" : "No se pudo cambiar el email");
    return null;
  });
}

export async function cambiarContrasena(clave: ClavePersona, contrasena: string): Promise<Resultado<null>> {
  return seguro(async () => {
    await soloCristian();
    if (typeof contrasena !== "string" || contrasena.length < 8) throw new ErrorUsuario("La contraseña tiene que tener al menos 8 caracteres");
    const { error } = await admin().auth.admin.updateUserById(await idDe(clave), { password: contrasena });
    if (error) throw new ErrorUsuario("No se pudo cambiar la contraseña");
    return null;
  });
}

// Enlace para entrar sin contraseña. No se envía por email (sin servidor de correo propio, Supabase solo manda
// a los miembros del equipo de Supabase): se copia y se manda por WhatsApp. Lo abre /auth/confirmar.
export async function crearEnlaceMagico(clave: ClavePersona): Promise<Resultado<string>> {
  return seguro(async () => {
    await soloCristian();
    const email = await emailDe(await idDe(clave));
    const { data, error } = await admin().auth.admin.generateLink({ type: "magiclink", email });
    const token = data?.properties?.hashed_token;
    if (error || !token) throw new ErrorUsuario("No se pudo crear el enlace");
    const h = await headers();
    const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
    return `${origen}/auth/confirmar?token_hash=${encodeURIComponent(token)}`;
  });
}

export async function cambiarRol(clave: ClavePersona, d: { rol: string; es_admin: boolean }): Promise<Resultado<null>> {
  return seguro(async () => {
    await soloCristian();
    const base = admin();
    if (!d.es_admin) {
      const { data } = await base.from("perfiles").select("clave").eq("es_admin", true);
      if ((data ?? []).every((p) => p.clave === clave)) throw new ErrorUsuario("No se puede quitar el último administrador");
    }
    const { error } = await base.from("perfiles").update({ rol: String(d.rol ?? "").trim().slice(0, 40), es_admin: !!d.es_admin }).eq("id", await idDe(clave));
    if (error) throw new ErrorUsuario("No se pudo guardar");
    return null;
  });
}
