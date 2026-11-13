import { Armazon } from "@/components/armazon";
import { AvisosEntrada } from "@/components/avisos-entrada";
import { FichaTarea } from "@/components/tareas/ficha";
import { VentanaNuevaTarea } from "@/components/tareas/nueva";
import { Toasts } from "@/components/toasts";
import { ProveedorPerfiles } from "@/lib/datos/perfiles";
import { sesion } from "@/lib/sesion";
import { servidor } from "@/lib/supabase/servidor";
import type { ClavePersona, Perfil } from "@/lib/tipos";

// Todo lo que va detrás del login: comprueba la sesión, lee los 3 perfiles y monta el armazón
export default async function LayoutPanel({ children }: LayoutProps<"/">) {
  const yo = await sesion();
  const { data } = await (await servidor()).from("perfiles").select("id, clave, nombre, rol, foto_url, es_admin");
  const perfiles = Object.fromEntries((data ?? []).map((p) => [p.clave, p])) as Record<ClavePersona, Perfil>;
  return (
    <ProveedorPerfiles perfiles={perfiles} yo={yo}>
      <Armazon>{children}</Armazon>
      <FichaTarea />
      <VentanaNuevaTarea />
      <AvisosEntrada />
      <Toasts />
    </ProveedorPerfiles>
  );
}
