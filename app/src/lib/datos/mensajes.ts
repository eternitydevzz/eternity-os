"use client";
import { useCallback, useMemo } from "react";
import { navegador } from "@/lib/supabase/navegador";
import { cambiarEnPantalla, useTabla } from "@/lib/datos/almacen";
import { usePerfiles } from "@/lib/datos/perfiles";
import type { Mensaje } from "@/lib/tipos";

// Mismo almacén que useSinLeer (todos los mensajes que puedo ver): una sola carga y una sola suscripción en vivo.
// shortcut: lee todos los mensajes (3 personas, poco volumen); si crece, filtrar por canal en la base.
const OPCIONES = { tabla: "mensajes" };

// Mensajes de un canal (los de primer nivel y las respuestas de hilo), en vivo y por orden de llegada
export function useMensajes(canal: string): {
  mensajes: Mensaje[];
  enviar(texto: string, respondeA?: string): Promise<void>;
  reaccionar(id: string, r: "visto" | "hecho" | "ok"): Promise<void>;
} {
  const { yo } = usePerfiles();
  const { filas } = useTabla<Mensaje>(OPCIONES);
  const mensajes = useMemo(
    () => filas.filter((m) => m.canal === canal).sort((a, b) => a.creado_en.localeCompare(b.creado_en)),
    [filas, canal],
  );

  const enviar = useCallback(async (texto: string, respondeA?: string) => {
    const t = texto.trim();
    if (!t) return;
    const { error } = await navegador().from("mensajes").insert({ canal, autor: yo.clave, texto: t, responde_a: respondeA ?? null });
    if (error) throw new Error("No se pudo enviar el mensaje. Revisa la conexión.");
  }, [canal, yo.clave]);

  // Pone o quita mi reacción. shortcut: manda el JSON entero; si dos reaccionan al mismo mensaje en el mismo instante,
  // gana el último (3 personas: casi imposible). Si molesta, pasar a una función en la base.
  const reaccionar = useCallback(async (id: string, r: "visto" | "hecho" | "ok") => {
    const m = filas.find((x) => x.id === id);
    if (!m) return;
    const xs = m.reacciones[r] ?? [];
    const reacciones = { ...m.reacciones, [r]: xs.includes(yo.clave) ? xs.filter((k) => k !== yo.clave) : [...xs, yo.clave] };
    cambiarEnPantalla("mensajes", id, { reacciones });
    const { error } = await navegador().from("mensajes").update({ reacciones }).eq("id", id);
    if (error) {
      cambiarEnPantalla("mensajes", id, { reacciones: m.reacciones });
      throw new Error("No se pudo guardar la reacción.");
    }
  }, [filas, yo.clave]);

  return { mensajes, enviar, reaccionar };
}
