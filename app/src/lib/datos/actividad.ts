"use client";
import { useCallback, useMemo } from "react";
import { navegador } from "@/lib/supabase/navegador";
import { useTabla } from "@/lib/datos/almacen";
import { usePerfiles } from "@/lib/datos/perfiles";
import type { Actividad } from "@/lib/tipos";

// Comentarios y registro de cambios de una tarea, en vivo. Nadie los cambia ni los borra.
export function useActividad(tareaId: string) {
  const { yo } = usePerfiles();
  const opciones = useMemo(() => ({ tabla: "tarea_actividad", filtro: { columna: "tarea_id", valor: tareaId }, orden: { columna: "creado_en", asc: true } }), [tareaId]);
  const { filas } = useTabla<Actividad>(opciones);
  const actividad = useMemo(() => [...filas].sort((a, b) => a.creado_en.localeCompare(b.creado_en)), [filas]);

  const anadir = useCallback(async (tipo: Actividad["tipo"], texto: string) => {
    const t = texto.trim();
    if (!t) return;
    const { error } = await navegador().from("tarea_actividad").insert({ tarea_id: tareaId, autor: yo.clave, tipo, texto: t });
    if (error) throw new Error("No se pudo guardar. Inténtalo de nuevo.");
  }, [tareaId, yo.clave]);

  const comentar = useCallback((texto: string) => anadir("comentario", texto), [anadir]);
  const registrar = useCallback((texto: string) => anadir("registro", texto), [anadir]);
  return { actividad, comentar, registrar };
}
