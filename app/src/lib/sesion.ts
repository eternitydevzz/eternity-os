import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { servidor } from "@/lib/supabase/servidor";
import { ErrorUsuario } from "@/lib/resultado";
import type { Perfil } from "@/lib/tipos";

// Quién ha entrado. Sin sesión (o sin perfil), al login. Una sola consulta por petición (cache).
export const sesion = cache(async (): Promise<Perfil> => {
  const supabase = await servidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: perfil } = await supabase.from("perfiles").select("id, clave, nombre, rol, foto_url, es_admin").eq("id", data.user.id).single();
  if (!perfil) redirect("/login");
  return perfil as Perfil;
});

// Igual que sesion(), pero solo para el administrador
export async function soloAdmin(): Promise<Perfil> {
  const yo = await sesion();
  if (!yo.es_admin) throw new ErrorUsuario("Solo el administrador puede hacer esto");
  return yo;
}

// Solo Cristian (Cristian, 25 nov: la ficha de acceso de las personas solo la ve él). C es Cristian y la clave
// no se puede cambiar desde el navegador (grant de perfiles), así que basta con mirar la clave.
export async function soloCristian(): Promise<Perfil> {
  const yo = await soloAdmin();
  if (yo.clave !== "C") throw new ErrorUsuario("Solo Cristian puede hacer esto");
  return yo;
}
