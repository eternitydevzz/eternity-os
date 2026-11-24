import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { admin } from "@/lib/supabase/admin";
import type { Perfil } from "@/lib/tipos";

// Claves del MCP: se enseña la clave una vez y en la base solo queda su resumen SHA-256 (tabla claves_mcp)
export const resumenDe = (clave: string) => createHash("sha256").update(clave).digest("hex");
export const claveNueva = () => `eos_${randomBytes(32).toString("base64url")}`;

// «Authorization: Bearer eos_…» → el perfil dueño de la clave, solo si sigue siendo administrador
export async function perfilDeCabecera(cabecera: string | null): Promise<Perfil | null> {
  const clave = /^Bearer (eos_[\w-]{20,})$/.exec(cabecera ?? "")?.[1];
  if (!clave) return null;
  const base = admin();
  const { data } = await base.from("claves_mcp").select("perfil_id").eq("resumen", resumenDe(clave)).maybeSingle();
  if (!data) return null;
  const { data: p } = await base.from("perfiles").select("id, clave, nombre, rol, foto_url, es_admin").eq("id", data.perfil_id).maybeSingle();
  if (!p?.es_admin) return null;
  await base.from("claves_mcp").update({ usada_en: new Date().toISOString() }).eq("perfil_id", p.id);
  return p as Perfil;
}
