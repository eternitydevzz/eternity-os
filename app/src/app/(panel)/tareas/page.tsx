"use client";
// Mis tareas (maqueta 1634-1668): tabla que se ordena, foco del día y notas personales.
import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Plus } from "lucide-react";
import { ChipDepartamento, ChipPrioridad } from "@/components/chips";
import { useMover } from "@/components/tablero";
import { abrirTarea } from "@/components/tareas/ficha";
import { nuevaTarea } from "@/components/tareas/nueva";
import { FocoDia, Notas } from "@/components/tareas/notas";
import { Cabecera } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { DEPARTAMENTOS, ESTADOS } from "@/lib/constantes";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import { corto } from "@/lib/formato";
import type { Estado, Tarea } from "@/lib/tipos";

type Col = "tarea" | "dept" | "prio" | "fecha" | "estado";
const fechaN = (t: Tarea) => t.fecha ?? "9999"; // sin fecha, al final
const CMP: Record<Col, (a: Tarea, b: Tarea) => number> = {
  fecha: (a, b) => fechaN(a).localeCompare(fechaN(b)),
  prio: (a, b) => a.prioridad - b.prioridad,
  dept: (a, b) => DEPARTAMENTOS[a.departamento].nombre.localeCompare(DEPARTAMENTOS[b.departamento].nombre, "es"),
  tarea: (a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }),
  estado: (a, b) => Number(a.estado !== "curso") - Number(b.estado !== "curso"),
};
const TONO: Record<Estado, string> = { pendiente: "bg-panel-2 text-texto-2 ring-1 ring-borde", curso: "bg-primario-suave text-morado", hecho: "bg-ok-suave text-ok" };

export default function Pagina() {
  const { yo } = usePerfiles();
  const { tareas, cargando } = useTareas();
  const [orden, setOrden] = useState<{ col: Col; dir: 1 | -1 }>({ col: "fecha", dir: 1 });
  const ts = tareas.filter((t) => t.responsables.includes(yo.clave));
  const pend = ts.filter((t) => t.estado !== "hecho"), hechas = ts.filter((t) => t.estado === "hecho");
  const pct = ts.length ? Math.round((hechas.length / ts.length) * 100) : 0;

  return (
    <div className="grid grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)] items-start gap-4 max-[1180px]:grid-cols-1">
      <Cabecera titulo="Mis tareas" subtitulo="Tus tareas en una tabla que se ordena, y tus notas" />
      <div className="tarjeta p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[160px] flex-1">
            <b className="text-[17px]">{pend.length} pendiente{pend.length === 1 ? "" : "s"}</b>
            <div className="text-[13px] text-texto-3">{hechas.length} de {ts.length} hechas · {pct} % · toca una cabecera para ordenar</div>
          </div>
          <button className="btn-primario px-3 py-[7px] text-[12.5px]" onClick={() => nuevaTarea()}><Plus className="h-4 w-4" />Nueva tarea</button>
        </div>
        <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tareas hechas" className="mt-2 h-[7px] overflow-hidden rounded-[9px] bg-panel-2">
          <i className="block h-full rounded-[9px] bg-ok" style={{ width: `${pct}%` }} />
        </div>
        {pend.length
          ? <Tabla xs={pend} orden={orden} setOrden={setOrden} />
          : <Vacio icono="party-popper" texto={cargando ? "Cargando…" : "No tienes nada pendiente. ¡Buen trabajo!"} />}
        {hechas.length > 0 && (
          <details className="mt-3.5">
            <summary className="titulo-seccion cursor-pointer py-1.5">Hechas · {hechas.length}</summary>
            <Tabla xs={hechas} orden={orden} setOrden={setOrden} />
          </details>
        )}
      </div>
      <div className="grid content-start gap-4">
        <FocoDia />
        <Notas />
      </div>
    </div>
  );
}

function Tabla({ xs, orden, setOrden }: { xs: Tarea[]; orden: { col: Col; dir: 1 | -1 }; setOrden: (o: { col: Col; dir: 1 | -1 }) => void }) {
  const mover = useMover();
  const ordenadas = [...xs].sort((a, b) => orden.dir * CMP[orden.col](a, b) || CMP.fecha(a, b) || CMP.prio(a, b));
  const th = (col: Col, txt: string, movil = true) => {
    const on = orden.col === col;
    const pulsar = () => setOrden(on ? { col, dir: orden.dir === 1 ? -1 : 1 } : { col, dir: 1 });
    return (
      <th aria-sort={on ? (orden.dir === 1 ? "ascending" : "descending") : "none"}
        className={`whitespace-nowrap max-[820px]:px-2 ${movil ? "" : "max-[820px]:hidden"}`}>
        <button type="button" title={`Ordenar por ${txt.toLowerCase()}`} onClick={pulsar} className="cursor-pointer select-none uppercase hover:text-texto">
          {txt} {on && (orden.dir === 1 ? <ArrowUp className="inline h-3 w-3 align-[-2px]" /> : <ArrowDown className="inline h-3 w-3 align-[-2px]" />)}
        </button>
      </th>
    );
  };
  return (
    <div className="-mx-2 mt-2 overflow-x-auto">
      <table className="tabla">
        <thead>
          <tr>
            <th className="max-[820px]:px-2"><span className="sr-only">Hecha</span></th>
            {th("tarea", "Tarea")}{th("dept", "Departamento", false)}{th("prio", "Prioridad")}{th("fecha", "Fecha")}{th("estado", "Estado", false)}
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((t) => {
            const hecha = t.estado === "hecho";
            return (
              <tr key={t.id} role="button" tabIndex={0} aria-label={`${t.id}: ${t.titulo}`} onClick={() => abrirTarea(t.id)}
                onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrirTarea(t.id); } }}
                className={`cursor-pointer hover:bg-panel-2 [&>td]:max-[820px]:px-2 ${hecha ? "[&>td]:text-texto-3" : ""}`}>
                <td className="w-[46px] pr-0">
                  <button type="button" aria-label={`${hecha ? "Desmarcar" : "Marcar"} ${t.id} como hecha`}
                    onClick={(e) => { e.stopPropagation(); void mover(t, hecha ? "pendiente" : "hecho"); }}
                    className={`grid h-[30px] w-[30px] place-items-center rounded-full border-2 transition-all ${hecha ? "border-ok bg-ok text-white" : "border-borde-fuerte text-transparent hover:border-ok hover:text-ok"}`}>
                    <Check className="h-4 w-4" />
                  </button>
                </td>
                <td>
                  <b className={hecha ? "font-medium line-through" : ""}>{t.titulo}</b>
                  <div className="mt-0.5 text-[13px] text-texto-3">{t.id}{t.bloqueo ? " · bloqueada" : ""}</div>
                </td>
                <td className="max-[820px]:hidden"><ChipDepartamento d={t.departamento} /></td>
                <td><ChipPrioridad p={t.prioridad} /></td>
                <td className="whitespace-nowrap text-[13px]">{t.fecha ? corto(t.fecha) : "sin fecha"}</td>
                <td className="max-[820px]:hidden"><span className={`chip ${TONO[t.estado]}`}>{ESTADOS[t.estado]}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
