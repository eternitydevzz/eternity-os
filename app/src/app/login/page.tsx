import { redirect } from "next/navigation";
import { admin } from "@/lib/supabase/admin";
import { servidor } from "@/lib/supabase/servidor";
import { Formulario } from "./formulario";
import type { ClavePersona } from "@/lib/tipos";

export const metadata = { title: "Entrar · Eternity OS" };

// Pantalla de entrada (maqueta 694-716): los 3 perfiles, la contraseña y «Entrar»
export default async function Login() {
  const { data } = await (await servidor()).auth.getUser();
  if (data.user) redirect("/inicio");
  const { data: perfiles } = await admin().from("perfiles").select("clave, nombre, rol, foto_url").order("clave");
  const orden: ClavePersona[] = ["C", "J", "T"];
  const lista = (perfiles ?? [])
    .map((p) => ({ clave: p.clave as ClavePersona, nombre: p.nombre as string, rol: (p.rol as string).split(" · ")[0], foto: p.foto_url as string | null }))
    .sort((a, b) => orden.indexOf(a.clave) - orden.indexOf(b.clave));
  return <Formulario perfiles={lista} />;
}
