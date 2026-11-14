"use client";

import type { ReactNode } from "react";
import { ArrowRight, Info } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Vacio } from "@/components/vacio";
import { corto, desdeIso, isoDe } from "@/lib/formato";
import type { CanalPieza, Elemento, Lanzamiento, Pieza } from "@/lib/tipos";
import { CANALES_L, CANALES_PUBLICAR, EST_P, type AbrirPieza } from "./calendario";
import { enRango, fasesDeLanz, masDias, type Fase } from "./fases";

// Pestaña Resumen (maqueta 2190-2210)
function Celda({ lab, v, sub, extra }: { lab: string; v: ReactNode; sub: string; extra?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3 border-l border-borde px-4 py-[11px] first:border-l-0 max-[820px]:px-3 max-[820px]:py-2.5 max-[820px]:[&:nth-child(3)]:border-l-0 max-[820px]:[&:nth-child(n+3)]:border-t">
      <span className="min-w-0 flex-1">
        <span className="titulo-seccion block truncate text-[10px] tracking-[0.1em]">{lab}</span>
        <span className="flex items-baseline gap-2">
          <span className="whitespace-nowrap text-xl leading-[1.2] font-semibold tracking-[-0.03em] tabular-nums max-[820px]:text-lg">{v}</span>
          <span className="truncate text-[11.5px] text-texto-3">{sub}</span>
        </span>
        {extra}
      </span>
    </div>
  );
}

const Barra = ({ pct, etiqueta, color = "bg-primario" }: { pct: number; etiqueta: string; color?: string }) => (
  <div className="mt-1.5 h-1 overflow-hidden rounded-[9px] bg-panel-2" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={etiqueta}>
    <i className={`block h-full rounded-[9px] ${color}`} style={{ width: `${pct}%` }} />
  </div>
);

export function Resumen({ L, pz, pzF, nTareas, hechos, total, fase, alAbrir, alPestana }: {
  L: Elemento<Lanzamiento>; pz: Elemento<Pieza>[]; pzF: Elemento<Pieza>[]; nTareas: number; hechos: number; total: number;
  fase: Fase | null; alAbrir: AbrirPieza; alPestana: (p: string) => void;
}) {
  const { ini, fin, nota } = L.datos;
  const ahora = new Date(), hoy = isoDe(ahora), dIni = desdeIso(ini), dFin = desdeIso(fin);
  const fases = fasesDeLanz(L.datos), actual = fases.find((f) => enRango(f, hoy));
  const enCurso = hoy >= ini && hoy <= fin, nDias = Math.round((+dFin - +dIni) / 864e5) + 1;
  const ms = Math.max(0, +dIni - +ahora), dd = Math.floor(ms / 864e5), hh = Math.floor((ms % 864e5) / 36e5);
  const pct = total ? Math.round((hechos / total) * 100) : 0;
  const proximas = (fase ? pzF : pz.filter((z) => z.datos.f >= hoy))
    .sort((a, b) => (a.datos.f + a.datos.hora).localeCompare(b.datos.f + b.datos.hora)).slice(0, fase ? 10 : 6);
  const fila = "-mx-1.5 flex min-h-10 cursor-pointer items-center gap-2.5 rounded-[10px] border-t border-borde px-1.5 py-1 first-of-type:border-t-0 hover:bg-panel-2";
  const tecla = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };

  return (
    <>
      <div className="tarjeta mb-3 grid grid-cols-4 overflow-hidden max-[820px]:grid-cols-2">
        <Celda
          lab={ahora < dIni ? "Empieza en" : enCurso ? "En marcha" : "Terminado"}
          v={ahora < dIni ? `${dd} día${dd === 1 ? "" : "s"}` : enCurso ? `Día ${Math.floor((+ahora - +dIni) / 864e5) + 1} de ${nDias}` : corto(fin)}
          sub={`${ahora < dIni ? `y ${hh} h · ` : ""}${corto(ini)} – ${corto(fin)} ${fin.slice(0, 4)}`}
        />
        <Celda lab="Progreso" v={`${pct} %`} sub={`${hechos} de ${total}`} extra={<Barra pct={pct} etiqueta="Progreso del lanzamiento" />} />
        <Celda lab="Fase" v={actual ? actual[0] : "Cerrado"} sub={actual ? `hasta el ${corto(actual[2])}` : `desde el ${corto(masDias(fin, 4))}`} />
        <Celda lab="Piezas" v={pz.length} sub={`${pz.filter((z) => z.datos.est === "publicada").length} publicadas · ${nTareas} tarea${nTareas === 1 ? "" : "s"}`} />
      </div>
      {nota && (
        <div className="mx-0.5 mb-4 flex gap-2 text-[12.5px] text-texto-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-oro" aria-hidden="true" /><span>{nota}</span>
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] items-start gap-4 max-[1180px]:grid-cols-1">
        <div className="tarjeta px-4 py-3.5">
          <div className="mb-1 flex items-center">
            <span className="titulo-seccion">{fase ? `Piezas de «${fase[0]}»` : "Lo próximo que sale"}</span>
            <button type="button" className="ml-auto inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-texto-2 hover:text-texto" onClick={() => alPestana("calendario")}>
              Ver calendario<ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {proximas.length ? proximas.map((z) => {
            const c = CANALES_L[z.datos.canal];
            return (
              <div key={z.id} className={fila} role="button" tabIndex={0} onClick={() => alAbrir(z.id)} onKeyDown={tecla(() => alAbrir(z.id))} aria-label={`${c.n}: ${z.datos.t}`}>
                <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg ${c.tono}`} title={c.n}><c.Ico className="h-3.5 w-3.5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold max-[820px]:whitespace-normal">{z.datos.t}</span>
                {z.datos.est && <span className="whitespace-nowrap text-xs text-texto-3">{EST_P[z.datos.est]}</span>}
                {z.datos.q && <Avatar clave={z.datos.q} tamano={22} />}
                <span className="min-w-[88px] whitespace-nowrap text-right text-xs text-texto-3">{corto(z.datos.f)}{z.datos.hora ? ` · ${z.datos.hora}` : ""}</span>
              </div>
            );
          }) : <Vacio icono="calendar" texto={fase ? "Esta fase no tiene piezas." : "No hay nada programado desde hoy"} />}
        </div>
        <div className="tarjeta px-4 py-3.5">
          <span className="titulo-seccion mb-1 block">Canales</span>
          {CANALES_PUBLICAR.map((k: CanalPieza) => {
            const { n, Ico, tono, punto } = CANALES_L[k];
            const xs = pzF.filter((z) => z.datos.canal === k), pub = xs.filter((z) => z.datos.est === "publicada").length;
            const sig = xs.filter((z) => z.datos.f >= hoy).sort((a, b) => a.datos.f.localeCompare(b.datos.f))[0];
            return (
              <div key={k} className="-mx-2 cursor-pointer rounded-xl border-t border-borde px-2 py-2.5 first-of-type:border-t-0 hover:bg-panel-2" role="button" tabIndex={0}
                onClick={() => alPestana(k)} onKeyDown={tecla(() => alPestana(k))} aria-label={`Ver el calendario de ${n}`}>
                <div className="flex items-center gap-2">
                  <span className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg ${tono}`}><Ico className="h-3.5 w-3.5" aria-hidden="true" /></span>
                  <b>{n}</b><span className="ml-auto text-xs text-texto-3">{pub} de {xs.length}</span>
                </div>
                <Barra pct={xs.length ? (pub / xs.length) * 100 : 0} etiqueta={`${n} publicadas`} color={punto} />
                <div className="mt-[5px] truncate text-xs text-texto-3">{sig ? `Siguiente: ${sig.datos.t} · ${corto(sig.datos.f)}` : "Nada programado"}</div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
