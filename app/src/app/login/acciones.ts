"use server";

import { redirect } from "next/navigation";
import { admin } from "@/lib/supabase/admin";
import { servidor } from "@/lib/supabase/servidor";
import type { Resultado } from "@/lib/resultado";
import type { ClavePersona } from "@/lib/tipos";

// Entrar con el perfil elegido en la pantalla de la maqueta: se busca su email y se inicia sesión con su contraseña
export async function entrar(clave: ClavePersona, contrasena: string): Promise<Resultado<null>> {
  if (typeof clave !== "string" || !/^[A-Z]$/.test(clave) || typeof contrasena !== "string" || !contrasena) {
    return { ok: false, error: "Contraseña incorrecta" };
  }
  const base = admin();
  const { data: perfil } = await base.from("perfiles").select("id").eq("clave", clave).single();
  if (!perfil) return { ok: false, error: "Contraseña incorrecta" };
  const { data: usuario } = await base.auth.admin.getUserById(perfil.id);
  const email = usuario.user?.email;
  if (!email) return { ok: false, error: "Contraseña incorrecta" };
  const { error } = await (await servidor()).auth.signInWithPassword({ email, password: contrasena });
  if (error) return { ok: false, error: error.status === 429 ? "Demasiados intentos. Espera un momento." : "Contraseña incorrecta" };
  return { ok: true, dato: null };
}

export async function salir() {
  await (await servidor()).auth.signOut();
  redirect("/login");
}
