"use client";
import { useCallback } from "react";
import { navegador } from "@/lib/supabase/navegador";
import { cambiarEnPantalla, useTabla } from "@/lib/datos/almacen";
import { guardarCambios } from "@/lib/datos/nucleo";
import type { Tarea } from "@/lib/tipos";

const OPCIONES = { tabla: "tareas" };
const actualizar = async (id: string, cambios: Partial<Tarea>) => await navegador().from("tareas").update(cambios).eq("id", id);

export function useTareas() {
  const { filas, cargando, recargar } = useTabla<Tarea>(OPCIONES);

  const crearTarea = useCallback(async (t: Omit<Tarea, "id" | "actualizado_en">): Promise<Tarea> => {
    const supabase = navegador();
    // El código (M19, V10…) lo pone la base: letra del departamento + siguiente número
    const { data, error } = await supabase.rpc("crear_tarea", { t });
    if (error || !data) throw new Error("No se pudo crear la tarea. Inténtalo de nuevo.");
    return data as Tarea;
  }, []);

  const cambiarTarea = useCallback(async (id: string, cambios: Partial<Tarea>) => {
    cambiarEnPantalla("tareas", id, cambios); // se ve al momento; el aviso en vivo lo confirma
    try {
      await guardarCambios<Tarea>(actualizar, id, cambios);
    } catch (e) {
      await recargar(); // vuelve a lo que hay de verdad en la base
      throw e;
    }
  }, [recargar]);

  const borrarTarea = useCallback(async (id: string) => {
    const { error } = await navegador().from("tareas").delete().eq("id", id);
    if (error) throw new Error("No se pudo borrar la tarea.");
  }, []);

  return { tareas: filas, cargando, crearTarea, cambiarTarea, borrarTarea };
}
