"use client";

import Link from "next/link";
import { ListChecks } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ChipDepartamento } from "@/components/chips";
import { Insignia } from "@/components/ui";
import { usePerfiles } from "@/lib/datos/perfiles";
import { useTareas } from "@/lib/datos/tareas";
import type { ClavePersona, Estado } from "@/lib/tipos";

// Administración › Personas (maqueta 2230-2240): las 3 personas con sus tareas por estado y sus departamentos
export function Personas() {
  const { perfiles, yo } = usePerfiles();
  const { tareas } = useTareas();
  return (
    <div className="grid gap-4 min-[1181px]:grid-cols-3 min-[821px]:grid-cols-2">
      {(Object.keys(perfiles) as ClavePersona[]).map((k) => {
        const p = perfiles[k];
        const ts = tareas.filter((t) => t.responsables.includes(k));
        const n = (e: Estado) => ts.filter((t) => t.estado === e).length;
        return (
          <div key={k} className="tarjeta vidrio px-5 py-7 text-center">
            <div className="flex justify-center"><Avatar clave={k} tamano={84} /></div>
            <h3 className="mt-3.5 text-xl">{p.nombre}{k === yo.clave && <> <Insignia tono="ok">Tú</Insignia></>}</h3>
            <div className="mt-1 min-h-9 text-sm text-texto-3">{p.rol}</div>
            <div className="my-[18px] grid grid-cols-3 gap-2">
              {([["Por hacer", n("pendiente")], ["En curso", n("curso")], ["Hecho", n("hecho")]] as const).map(([l, v]) => (
                <div key={l} className="rounded-[14px] bg-panel-2 p-2.5"><div className="text-[22px] font-semibold">{v}</div><div className="text-xs text-texto-3">{l}</div></div>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[...new Set(ts.map((t) => t.departamento))].map((d) => <ChipDepartamento key={d} d={d} />)}
            </div>
            {/* shortcut: lleva a Mis tareas sin filtrar por la persona; filtrar depende de cómo lo haga el agente A */}
            <Link href="/tareas" className="btn-secundario mt-[18px] w-full justify-center"><ListChecks className="h-4 w-4" aria-hidden="true" />Ver sus tareas</Link>
          </div>
        );
      })}
    </div>
  );
}
