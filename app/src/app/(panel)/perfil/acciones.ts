"use server";

import { ErrorUsuario, seguro, type Resultado } from "@/lib/resultado";
import { sesion } from "@/lib/sesion";
import { servidor } from "@/lib/supabase/servidor";

// Comprueba la actual (volviendo a entrar con ella, mismo usuario) y pone la nueva
export async function cambiarContrasena(actual: string, nueva: string): Promise<Resultado<null>> {
  return seguro(async () => {
    await sesion();
    if (typeof actual !== "string" || !actual) throw new ErrorUsuario("Escribe tu contraseña actual");
    if (typeof nueva !== "string" || nueva.length < 8) throw new ErrorUsuario("La nueva tiene que tener al menos 8 caracteres");
    if (nueva === actual) throw new ErrorUsuario("La nueva tiene que ser distinta de la actual");
    const supabase = await servidor();
    const email = (await supabase.auth.getUser()).data.user?.email;
    if (!email) throw new ErrorUsuario("Vuelve a iniciar sesión");
    const { error: mal } = await supabase.auth.signInWithPassword({ email, password: actual });
    if (mal) throw new ErrorUsuario(mal.status === 429 ? "Demasiados intentos. Espera un momento." : "La contraseña actual no es correcta");
    const { error } = await supabase.auth.updateUser({ password: nueva });
    if (error) throw new ErrorUsuario("No se pudo cambiar la contraseña. Inténtalo de nuevo.");
    return null;
  });
}
