"use client";

import type { ReactNode } from "react";
import { BarChart3, CalendarDays, Columns3, FileText, List, Palette, Wrench, type LucideIcon } from "lucide-react";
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
  return (
    <div className="mb-[30px] mt-7">
      <div className="flex flex-wrap items-end gap-2 border-b border-borde">
        <div className="inline-flex flex-wrap gap-2.5" role="tablist">
          {pestanasDe(d).map(([k, n, I]) => (
            <button
              key={k}
              role="tab"
              aria-selected={pestana === k}
              onClick={() => alCambiar(k)}
              className={`-mb-px flex min-h-9 items-center gap-2 border-b-2 px-1.5 pb-3.5 pt-2.5 text-[15px] font-semibold transition-colors ${pestana === k ? "border-primario text-texto" : "border-transparent text-texto-3 hover:text-texto"}`}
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
