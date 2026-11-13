"use client";

import { useState } from "react";
import { LineChart, Table } from "lucide-react";
import { Icono } from "@/components/icono";
import { Vacio } from "@/components/vacio";
import { AREAS, DEPARTAMENTOS, METRICAS } from "@/lib/constantes";
import { useMetricas } from "@/lib/datos/metricas";
import { corto } from "@/lib/formato";
import type { Departamento } from "@/lib/tipos";
import { Dif, useConfigMetricas } from "@/components/metricas/banda";
import { Grafico } from "@/components/metricas/grafico";
import { formatoMetrica, haceDias, progresoMeta } from "@/components/metricas/metricas";

const RANGOS = [7, 14, 30] as const;

// Pestaña Métricas del departamento (maqueta 1956-1988): áreas, rango, 4 tarjetas, gráfico o tabla, y las metas de la semana.
// Los desgloses de ejemplo de la maqueta (por campaña, por reel, por persona…) no se hacen: no hay de dónde sacarlos.
export function MetricasDepartamento({ d }: { d: Departamento }) {
  const areas = Object.entries(AREAS[d]);
  const [area, setArea] = useState(areas[0][0]);
  const [elegida, setElegida] = useState<Record<string, string>>({});
  const [rango, setRango] = useState<(typeof RANGOS)[number]>(14);
  const [tabla, setTabla] = useState(false);
  const { metas } = useConfigMetricas(d);
  const hoy = haceDias(0);
  // 60 días: el rango más largo (30) y los 30 anteriores para comparar
  const { serie, valor } = useMetricas(haceDias(59), hoy);

  const claves = AREAS[d][area]?.[2] ?? areas[0][1][2];
  const k = elegida[area] ?? claves[0];
  const valores = serie(k).slice(-rango);
  const fechas = valores.map((_, i) => corto(haceDias(rango - 1 - i)));
  const enRango = (c: string) => valor(c, haceDias(rango - 1), hoy);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="tarjeta vidrio inline-flex flex-wrap gap-0.5 p-[5px]" role="tablist" aria-label={`Área de ${DEPARTAMENTOS[d].nombre}`}>
          {areas.map(([a, [n, ic]]) => (
            <button key={a} role="tab" aria-selected={area === a} onClick={() => { setArea(a); setTabla(false); }}
              className={`flex min-h-9 items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[13px] font-semibold ${area === a ? "bg-primario text-white shadow-[0_4px_14px_rgb(163_33_44/.3)]" : "text-texto-2 hover:bg-panel-2"}`}>
              <Icono nombre={ic} className="h-[15px] w-[15px]" />{n}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1.5" role="group" aria-label="Rango de días">
          {RANGOS.map((r) => (
            <button key={r} aria-pressed={rango === r} onClick={() => setRango(r)}
              className={`flex min-h-[34px] items-center rounded-[10px] border px-3 py-[7px] text-[12.5px] font-semibold transition-all ${rango === r ? "border-primario bg-primario-suave text-primario" : "border-borde text-texto-2"}`}>
              {r} días
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 min-[821px]:grid-cols-4">
        {claves.map((c) => {
          const v = enRango(c);
          return (
            <button key={c} aria-pressed={c === k} onClick={() => setElegida({ ...elegida, [area]: c })}
              className={`tarjeta vidrio flex min-w-0 flex-col gap-1 px-[18px] py-4 text-left transition-all ${c === k ? "border-primario shadow-[inset_0_0_0_1px_var(--primario),var(--sombra)]" : ""}`}>
              <span className="titulo-seccion">{METRICAS[c][0]}</span>
              <span className={`font-semibold tabular-nums tracking-[-0.03em] ${v === null ? "text-base text-texto-3" : "text-[26px]"}`}>{formatoMetrica(c, v)}</span>
              <Dif k={c} actual={v} anterior={valor(c, haceDias(2 * rango - 1), haceDias(rango))} dias={rango} />
            </button>
          );
        })}
      </div>

      <div className="tarjeta vidrio p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div>
            <b className="text-base">{METRICAS[k][0]} por día</b>
            <div className="text-sm text-texto-3">Últimos {rango} días · toca otra tarjeta de arriba para cambiar el dato</div>
          </div>
          <button className="btn-secundario ml-auto min-h-[34px] px-3 py-[7px] text-[12.5px]" onClick={() => setTabla(!tabla)}>
            {tabla ? <LineChart className="h-4 w-4" aria-hidden="true" /> : <Table className="h-4 w-4" aria-hidden="true" />}
            {tabla ? "Ver gráfico" : "Ver tabla"}
          </button>
        </div>
        {valores.every((v) => v === null) ? (
          <Vacio icono="activity" texto="Sin datos" />
        ) : tabla ? (
          <div className="mt-2.5 max-h-[280px] overflow-y-auto">
            <table className="tabla">
              <thead><tr><th>Día</th><th className="text-right">{METRICAS[k][0]}</th></tr></thead>
              <tbody>
                {fechas.map((f, i) => ({ f, v: valores[i] })).reverse().map(({ f, v }) => (
                  <tr key={f}><td>{f}</td><td className="text-right tabular-nums">{formatoMetrica(k, v)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Grafico key={`${k}|${rango}`} k={k} valores={valores} fechas={fechas} />
        )}
      </div>

      <div className="tarjeta vidrio mt-4 p-5">
        <span className="titulo-seccion">Metas de la semana</span>
        {metas.map(([n, c, obj]) => {
          const { p, texto } = progresoMeta(c, obj, c ? valor(c, haceDias(6), hoy) : null);
          return (
            <div key={n} className="mt-3">
              <div className="flex items-center gap-2 text-xs">
                <b className="truncate">{n}</b>
                <span className="ml-auto whitespace-nowrap text-texto-3">{texto}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-[9px] bg-panel-2" role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={n}>
                <i className={`block h-full rounded-[9px] ${p >= 1 ? "bg-ok" : "bg-primario"}`} style={{ width: `${p * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
