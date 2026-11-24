import "server-only";
import { claveLibre } from "@/lib/formato";
import { ErrorUsuario } from "@/lib/resultado";
import { admin } from "@/lib/supabase/admin";
import type { ClavePersona } from "@/lib/tipos";

// Añadir una persona al equipo (Cristian, 24 nov): crea su cuenta (email + contraseña inicial que escribe el admin)
// y su perfil con una clave libre. Si el perfil falla, se borra la cuenta para no dejar nada a medias.
// Quien llama comprueba antes que es administrador (la web con soloAdmin, el MCP con su clave).
export async function crearPersonaBase(d: { nombre: string; rol: string; email: string; contrasena: string; es_admin: boolean }): Promise<{ clave: ClavePersona }> {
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
}
