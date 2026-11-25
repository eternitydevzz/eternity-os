import { redirect } from "next/navigation";
import { admin } from "@/lib/supabase/admin";
import { servidor } from "@/lib/supabase/servidor";
import { ordenClaves } from "@/lib/formato";
import { Formulario } from "./formulario";
import type { ClavePersona } from "@/lib/tipos";

export const metadata = { title: "Entrar · Eternity OS" };

// Pantalla de entrada (maqueta 694-716): los 3 perfiles, la contraseña y «Entrar»
export default async function Login({ searchParams }: PageProps<"/login">) {
  const { enlace } = await searchParams;
  const { data } = await (await servidor()).auth.getUser();
  if (data.user) redirect("/inicio");
  const { data: perfiles } = await admin().from("perfiles").select("clave, nombre, foto_url").order("clave");
  const lista = (perfiles ?? [])
    .map((p) => ({ clave: p.clave as ClavePersona, nombre: p.nombre as string, foto: p.foto_url as string | null }))
    ;
  const orden = ordenClaves(lista.map((p) => p.clave));
  lista.sort((a, b) => orden.indexOf(a.clave) - orden.indexOf(b.clave));
  return <Formulario perfiles={lista} aviso={enlace === "caducado" ? "Ese enlace ya se usó o ha caducado. Pide otro a Cristian." : ""} />;
}
