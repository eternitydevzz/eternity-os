"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { navegador } from "@/lib/supabase/navegador";
import { COCIENTES } from "@/lib/constantes";
import { alVolver, valorCociente } from "@/lib/datos/nucleo";
import { desdeIso, isoDe } from "@/lib/formato";

type FilaMetrica = { clave: string; fecha: string; valor: number };

// Días entre dos fechas AAAA-MM-DD, incluidas las dos
function dias(desde: string, hasta: string) {
  const xs: string[] = [];
  for (let d = desdeIso(desde); isoDe(d) <= hasta; d.setDate(d.getDate() + 1)) xs.push(isoDe(d));
  return xs;
}

// Métricas diarias (tabla metricas_dia). Sin dato = null, nunca cero («Sin datos»).
export function useMetricas(desde: string, hasta: string) {
  const [filas, setFilas] = useState<FilaMetrica[]>([]);

  const cargar = useCallback(async () => {
    const { data, error } = await navegador().from("metricas_dia").select("clave, fecha, valor").gte("fecha", desde).lte("fecha", hasta);
    if (error) console.error("[datos] no se pudieron leer las métricas:", error.message);
    else setFilas((data ?? []).map((f) => ({ ...f, valor: Number(f.valor) })));
  }, [desde, hasta]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde la base (el setState llega después del await)
    void cargar();
    const visible = () => alVolver(document.visibilityState === "visible" ? "visible" : "hidden", () => void cargar());
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [cargar]);

  // porDia[fecha][clave] = valor
  const porDia = useMemo(() => {
    const m: Record<string, Record<string, number>> = {};
    for (const f of filas) (m[f.fecha] ??= {})[f.clave] = f.valor;
    return m;
  }, [filas]);

  const serie = useCallback((clave: string): (number | null)[] => dias(desde, hasta).map((d) => {
    const fila = porDia[d];
    if (!fila) return null;
    if (COCIENTES[clave]) return valorCociente([fila], clave);
    return fila[clave] ?? null;
  }), [desde, hasta, porDia]);

  const valor = useCallback((clave: string, a: string, b: string): number | null => {
    const enRango = Object.entries(porDia).filter(([d]) => d >= a && d <= b).map(([, f]) => f);
    if (COCIENTES[clave]) return valorCociente(enRango.filter((f) => COCIENTES[clave].some((k) => k in f)), clave);
    const conDato = enRango.filter((f) => clave in f);
    return conDato.length === 0 ? null : conDato.reduce((s, f) => s + f[clave], 0);
  }, [porDia]);

  return { serie, valor };
}
