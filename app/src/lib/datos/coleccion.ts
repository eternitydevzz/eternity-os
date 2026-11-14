"use client";
import { useCallback, useMemo } from "react";
import { navegador } from "@/lib/supabase/navegador";
import { cambiarEnPantalla, ponerEnPantalla, quitarDePantalla, useTabla } from "@/lib/datos/almacen";
import { guardarCambios } from "@/lib/datos/nucleo";
import { usePerfiles } from "@/lib/datos/perfiles";
import type { Elemento, TipoElemento } from "@/lib/tipos";

// Todo lo de poco volumen (SOPs, documentos, eventos, lanzamientos…) vive en la tabla `elementos`.
// `mio: true` = solo los míos (notas personales, foco, avisos vistos): filtra por propietario y lo pone al crear.
export function useColeccion<T>(tipo: TipoElemento, opciones?: { mio?: boolean }) {
  const { yo } = usePerfiles();
  const mio = !!opciones?.mio;
  const o = useMemo(() => ({ tabla: "elementos", filtro: { columna: "tipo", valor: tipo } }), [tipo]);
  const { filas, cargando, recargar } = useTabla<Elemento<T>>(o);
  const items = useMemo(
    () => filas.filter((f) => (mio ? f.propietario === yo.id : f.propietario === null)),
    [filas, mio, yo.id],
  );

  const crear = useCallback(async (datos: T): Promise<Elemento<T>> => {
    const { data, error } = await navegador()
      .from("elementos")
      .insert({ tipo, datos, propietario: mio ? yo.id : null })
      .select("id, tipo, datos, propietario, actualizado_en")
      .single();
    if (error || !data) throw new Error("No se pudo guardar. Inténtalo de nuevo.");
    ponerEnPantalla("elementos", data); // se ve al momento, sin esperar al aviso en vivo
    return data as Elemento<T>;
  }, [tipo, mio, yo.id]);

  // Manda solo los campos de `datos` que cambian: la base los mezcla con lo que hay (función cambiar_datos)
  const cambiar = useCallback(async (id: string, cambios: Partial<T>) => {
    const actual = filas.find((f) => f.id === id);
    if (actual) cambiarEnPantalla("elementos", id, { datos: { ...actual.datos, ...cambios } });
    try {
      await guardarCambios<T>(async (i, c) => await navegador().rpc("cambiar_datos", { p_id: i, p_cambios: c }), id, cambios);
    } catch (e) {
      await recargar();
      throw e;
    }
  }, [filas, recargar]);

  // Se quita de la pantalla al momento; si la base falla, vuelve
  const borrar = useCallback(async (id: string) => {
    quitarDePantalla("elementos", id);
    const { error } = await navegador().from("elementos").delete().eq("id", id);
    if (error) { await recargar(); throw new Error("No se pudo borrar."); }
  }, [recargar]);

  return { items, cargando, crear, cambiar, borrar };
}
