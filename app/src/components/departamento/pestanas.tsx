"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, CalendarDays, Columns3, FileText, List, Palette, Wrench, type LucideIcon } from "lucide-react";
import { useSubareas } from "@/components/departamento/subareas";
import { toast } from "@/components/toasts";
import { moverEn } from "@/lib/orden";
import type { Departamento } from "@/lib/tipos";

// Pestañas del departamento (maqueta 1833-1845, estilo «v2»: subrayadas). Marca solo en Marketing.
export type Pestana = "tablero" | "calendario" | "lista" | "metricas" | "documentos" | "herramientas" | "marca";
const TODAS: [Pestana, string, LucideIcon][] = [
  ["tablero", "Tablero", Columns3], ["calendario", "Calendario", CalendarDays], ["lista", "Lista", List], ["metricas", "Métricas", BarChart3],
  ["documentos", "Documentos", FileText], ["herramientas", "Herramientas", Wrench], ["marca", "Marca", Palette],
];
export const pestanasDe = (d: Departamento) => TODAS.filter(([k]) => k !== "marca" || d === "mk");
export const conSubareas = (p: Pestana) => p === "tablero" || p === "calendario" || p === "lista";

export function BarraPestanas({ d, pestana, alCambiar, accion, children }: {
  d: Departamento; pestana: Pestana; alCambiar: (p: Pestana) => void; accion?: ReactNode; children?: ReactNode;
}) {
  // Orden guardado (para los 3) en el registro de subáreas del departamento; las que falten van al final
  const { fila, cambiar } = useSubareas(d);
  const guardado = fila?.datos.pestanas ?? [];
  const base = pestanasDe(d);
  const lista = [...base].sort((a, b) => {
    const ia = guardado.indexOf(a[0]), ib = guardado.indexOf(b[0]);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const [arrastrada, setArrastrada] = useState<number | null>(null);
  const soltar = (hasta: number) => {
    if (arrastrada === null || arrastrada === hasta || !fila) return setArrastrada(null);
    const orden = moverEn(lista.map(([k]) => k), arrastrada, hasta);
    setArrastrada(null);
    cambiar(fila.id, { pestanas: orden }).catch(() => toast("No se pudo cambiar el orden.", { tipo: "error" }));
  };
  return (
    <div className="mb-[30px] mt-7">
      <div className="flex flex-wrap items-end gap-2 border-b border-borde">
        <div className="inline-flex flex-wrap gap-2.5" role="tablist">
          {lista.map(([k, n, I], i) => (
            <button
              key={k}
              role="tab"
              aria-selected={pestana === k}
              onClick={() => alCambiar(k)}
              draggable
              title="Arrastra para cambiar el orden"
              onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setArrastrada(i); }}
              onDragOver={(e) => { if (arrastrada !== null) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); soltar(i); }}
              onDragEnd={() => setArrastrada(null)}
              className={`${arrastrada === i ? "opacity-40" : ""} -mb-px flex cursor-grab min-h-9 items-center gap-2 border-b-2 px-1.5 pb-3.5 pt-2.5 text-[15px] font-semibold transition-colors ${pestana === k ? "border-primario text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}
            >
              <I className={`h-[17px] w-[17px] ${pestana === k ? "text-primario" : ""}`} aria-hidden="true" />{n}
            </button>
          ))}
        </div>
        <span className="ml-auto pb-2.5">{accion}</span>
      </div>
      {children}
    </div>
  );
}
