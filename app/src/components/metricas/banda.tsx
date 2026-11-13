"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import { AREAS, CABECERA_INICIAL, METRICAS } from "@/lib/constantes";
import { useColeccion } from "@/lib/datos/coleccion";
import { useMetricas } from "@/lib/datos/metricas";
import type { CabeceraMetricas, Departamento, MetaSemana } from "@/lib/tipos";
import { Chispa } from "@/components/metricas/grafico";
import { diferencia, formatoMetrica, haceDias, METAS_INICIALES } from "@/components/metricas/metricas";

export const areaDe = (d: Departamento, k: string) => Object.keys(AREAS[d]).find((a) => AREAS[d][a][2].includes(k));

// Los 4 números de cabecera y las 3 metas de un departamento: lo guardado por el administrador si es válido; si no, lo de la maqueta
export function useConfigMetricas(d: Departamento) {
  const cab = useColeccion<CabeceraMetricas>("cabecera_metricas");
  const met = useColeccion<MetaSemana>("meta_semana");
  const filaCab = cab.items.find((x) => x.datos.d === d);
  const filaMet = met.items.find((x) => x.datos.d === d);
  const c = filaCab?.datos.claves;
  const m = filaMet?.datos.metas;
  const claves = c?.length === 4 && new Set(c).size === 4 && c.every((k) => areaDe(d, k)) ? c : CABECERA_INICIAL[d];
  const metas = m?.length === 3 && m.every(([, k, o]) => o > 0 && (k === null || areaDe(d, k))) ? m : METAS_INICIALES[d];
  return { claves, metas, filaCab, filaMet, cab, met };
}

// Diferencia frente al periodo anterior (maqueta 1890-1896). Sin dato anterior no se enseña.
export function Dif({ k, actual, anterior, dias, corto }: { k: string; actual: number | null; anterior: number | null; dias: number; corto?: boolean }) {
  const r = diferencia(actual, anterior, METRICAS[k]?.[2] ?? "");
  if (!r) return null;
  const color = r.bueno === null ? "text-texto-3" : r.bueno ? "text-ok" : "text-mal";
  const I = r.pct >= 0 ? TrendingUp : TrendingDown;
  const txt = corto ? (r.bueno === null ? "" : r.bueno ? "mejor" : "peor") : `${r.bueno === null ? "frente a" : r.bueno ? "mejor que" : "peor que"} los ${dias} anteriores`;
  return (
    <span className={`inline-flex items-center gap-1 text-[12.5px] font-semibold ${corto ? "whitespace-nowrap text-[11.5px]" : "flex-wrap"} ${color}`}>
      <I className="h-3.5 w-3.5" aria-hidden="true" />
      {r.pct >= 0 ? "+" : "−"}{Math.abs(r.pct)} %
      {txt && <span className="font-medium text-texto-3">{txt}</span>}
    </span>
  );
}

const NOMBRE_CORTO: Record<string, string> = { gasto: "Gasto anuncios", seg: "Seguidores" };

// Banda de 4 números de la cabecera del departamento (maqueta 1919-1920): últimos 7 días frente a los 7 anteriores, con chispa de 14 días
export function BandaMetricas({ d }: { d: Departamento }) {
  const { claves } = useConfigMetricas(d);
  const hoy = haceDias(0);
  const { serie, valor } = useMetricas(haceDias(13), hoy);
  return (
    <div className="tarjeta vidrio mb-3 grid grid-cols-2 overflow-hidden min-[821px]:grid-cols-4">
      {claves.map((k, i) => {
        const v = valor(k, haceDias(6), hoy);
        return (
          <div key={k} title={`${METRICAS[k][0]} · comparado con los 7 días anteriores`}
            className={`flex min-w-0 items-center gap-3 px-4 py-[11px] text-left ${i % 2 ? "border-l border-borde" : ""} ${i > 0 && i % 2 === 0 ? "min-[821px]:border-l min-[821px]:border-borde" : ""} ${i > 1 ? "max-[820px]:border-t max-[820px]:border-borde" : ""}`}
            aria-label={`${METRICAS[k][0]}: ${formatoMetrica(k, v)} en los últimos 7 días`}>
            <span className="min-w-0">
              <span className="titulo-seccion block truncate text-[10px] tracking-[0.1em]">{NOMBRE_CORTO[k] ?? METRICAS[k][0]} · 7 d</span>
              <span className="flex items-baseline gap-2">
                <span className={`whitespace-nowrap font-semibold tabular-nums tracking-[-0.03em] ${v === null ? "text-sm text-texto-3" : "text-xl leading-tight"}`}>{formatoMetrica(k, v)}</span>
                <Dif k={k} actual={v} anterior={valor(k, haceDias(13), haceDias(7))} dias={7} corto />
              </span>
            </span>
            <Chispa valores={serie(k)} />
          </div>
        );
      })}
    </div>
  );
}
