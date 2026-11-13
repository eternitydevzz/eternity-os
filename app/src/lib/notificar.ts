"use client";
import { navegador } from "@/lib/supabase/navegador";
import type { ClavePersona } from "@/lib/tipos";

// Crea una notificación dentro de la app para cada persona de `para` (menos para mí mismo).
export async function notificar(
  para: ClavePersona[],
  aviso: { icono: string; tono: string; titulo: string; detalle: string; enlace: string },
): Promise<void> {
  const supabase = navegador();
  const { data: usuario } = await supabase.auth.getUser();
  const { data: perfiles, error } = await supabase.from("perfiles").select("id, clave").in("clave", [...new Set(para)]);
  if (error) throw new Error("No se pudo enviar el aviso.");
  const filas = (perfiles ?? []).filter((p) => p.id !== usuario.user?.id).map((p) => ({ para: p.id, ...aviso }));
  if (filas.length === 0) return;
  const { error: e2 } = await supabase.from("notificaciones").insert(filas);
  if (e2) throw new Error("No se pudo enviar el aviso.");
}
