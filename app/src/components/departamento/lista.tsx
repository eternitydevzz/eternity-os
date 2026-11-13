"use client";

import { Lock } from "lucide-react";
import { Pila } from "@/components/avatar";
import { ChipPrioridad } from "@/components/chips";
import { abrirTarea } from "@/components/tareas/ficha";
import { TONOS } from "@/components/ui";
import { Vacio } from "@/components/vacio";
import { ESTADOS } from "@/lib/constantes";
import { corto } from "@/lib/formato";
import type { Estado, Tarea } from "@/lib/tipos";

// Lista de tareas del departamento (maqueta 1781-1786): por fecha; las que no tienen fecha, al final.
const TONO: Record<Estado, string> = { pendiente: TONOS.neutro, curso: TONOS.morado, hecho: TONOS.ok };

export function Lista({ tareas }: { tareas: Tarea[] }) {
  const xs = [...tareas].sort((a, b) => (a.fecha ?? "9999").localeCompare(b.fecha ?? "9999") || a.id.localeCompare(b.id, "es", { numeric: true }));
  if (!xs.length) return <div className="tarjeta"><Vacio icono="inbox" texto="No hay tareas en esta subárea" /></div>;
  return (
    <div className="tarjeta overflow-x-auto">
      <table className="tabla">
        <thead><tr><th>#</th><th>Tarea</th><th>Subárea</th><th>Quién</th><th>Prioridad</th><th>Fecha</th><th>Estado</th></tr></thead>
        <tbody>
          {xs.map((t) => (
            <tr key={t.id} role="button" tabIndex={0} className="cursor-pointer hover:bg-panel-2" onClick={() => abrirTarea(t.id)} onKeyDown={(e) => { if (e.key === "Enter") abrirTarea(t.id); }}>
              <td className="text-[13px] text-texto-3">{t.id}</td>
              <td>
                <b>{t.titulo}</b>
                {t.bloqueo && <> <span className={`chip ${TONOS.mal}`}><Lock className="h-[13px] w-[13px]" />Bloqueada</span></>}
                {t.subtareas.length > 0 && <div className="text-[13px] text-texto-3">{t.subtareas.filter((s) => s.hecha).length}/{t.subtareas.length} subtareas</div>}
              </td>
              <td className="text-[13px] text-texto-3">{t.subarea}</td>
              <td><Pila claves={t.responsables} /></td>
              <td><ChipPrioridad p={t.prioridad} /></td>
              <td className="whitespace-nowrap text-[13px]">{t.fecha ? corto(t.fecha) : <span className="text-texto-3">Sin fecha</span>}</td>
              <td><span className={`chip ${TONO[t.estado]}`}>{ESTADOS[t.estado]}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
