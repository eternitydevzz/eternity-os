"use client";

import { Check, ListChecks, Lock, Repeat, X } from "lucide-react";
import { Pila } from "@/components/avatar";
import { ChipDepartamento, ChipPrioridad } from "@/components/chips";
import { abrirTarea } from "@/components/tareas/ficha";
import { ESTADOS, PRIORIDADES } from "@/lib/constantes";
import { corto } from "@/lib/formato";
import type { Tarea } from "@/lib/tipos";

// Tarjeta de una tarea (maqueta 1347-1353). Se arrastra entre columnas en el tablero y al pulsarla abre la ficha.
export function TarjetaTarea({ tarea: t, alAbrir = abrirTarea, alHecha, alBorrar }: {
  tarea: Tarea; alAbrir?: (id: string) => void; alHecha?: () => void; alBorrar?: () => void;
}) {
  const hecha = t.estado === "hecho";
  const hechas = t.subtareas.filter((s) => s.hecha).length;
  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      data-id={t.id}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", t.id);
        e.currentTarget.classList.add("opacity-35");
      }}
      onDragEnd={(e) => e.currentTarget.classList.remove("opacity-35")}
      onClick={() => alAbrir(t.id)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alAbrir(t.id); } }}
      aria-label={`${t.id}: ${t.titulo}. Prioridad ${PRIORIDADES[t.prioridad][0]}. ${ESTADOS[t.estado]}`}
      className={`group relative mb-2.5 cursor-pointer rounded-2xl border bg-panel-2 p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-borde-fuerte hover:shadow-[var(--sombra)] ${t.bloqueo ? "border-mal" : "border-borde"}`}
    >
      {(alHecha || alBorrar) && (
        // Acciones rápidas: se ven al pasar el ratón o con el teclado; en pantallas táctiles, siempre
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          {alHecha && (
            <button type="button" onClick={(e) => { e.stopPropagation(); alHecha(); }} onKeyDown={(e) => e.stopPropagation()}
              aria-label={hecha ? `Volver ${t.id} a Por hacer` : `Marcar ${t.id} como hecha`} title={hecha ? "Volver a Por hacer" : "Marcar como hecha"}
              className={`grid h-6 w-6 place-items-center rounded-full border transition-colors ${hecha ? "border-ok bg-ok text-white" : "border-borde-fuerte text-texto-3 hover:border-ok hover:text-ok"}`}>
              <Check className="h-3.5 w-3.5" />
            </button>
          )}
          {alBorrar && (
            <button type="button" onClick={(e) => { e.stopPropagation(); alBorrar(); }} onKeyDown={(e) => e.stopPropagation()}
              aria-label={`Borrar ${t.id}`} title="Borrar tarea"
              className="grid h-6 w-6 place-items-center rounded-full text-texto-3 transition-colors hover:bg-mal-suave hover:text-mal">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 pr-14">
        <ChipDepartamento d={t.departamento} />
        {t.bloqueo && <span className="chip bg-mal-suave text-mal"><Lock className="h-[13px] w-[13px]" />Bloqueada</span>}
        {t.repeticion && <span className="chip bg-panel-2 text-texto-2 ring-1 ring-borde"><Repeat className="h-[13px] w-[13px]" />{t.repeticion}</span>}
      </div>
      <div className="mb-3 mt-[9px] font-semibold leading-[1.35]">{t.titulo}</div>
      <div className="flex flex-wrap items-center gap-2">
        <Pila claves={t.responsables} />
        {t.subtareas.length > 0 && (
          <span className="flex items-center gap-[3px] text-[13px] text-texto-3" title="Subtareas">
            <ListChecks className="h-3.5 w-3.5" />{hechas}/{t.subtareas.length}
          </span>
        )}
        <span className="ml-auto flex items-center gap-2">
          <ChipPrioridad p={t.prioridad} />
          {t.fecha && <span className="text-[13px] text-texto-3">{corto(t.fecha)}</span>}
        </span>
      </div>
    </div>
  );
}
