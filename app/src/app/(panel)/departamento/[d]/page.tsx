"use client";

import { use, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Calendario } from "@/components/departamento/calendario";
import { Herramientas } from "@/components/departamento/herramientas";
import { Lista } from "@/components/departamento/lista";
import { Marca } from "@/components/departamento/marca";
import { Mision } from "@/components/departamento/mision";
import { BarraPestanas, conSubareas, pestanasDe, type Pestana } from "@/components/departamento/pestanas";
import { Subareas } from "@/components/departamento/subareas";
import { Documentos, subirDoc } from "@/components/documentos/documentos";
import { BandaMetricas } from "@/components/metricas/banda";
import { MetricasDepartamento } from "@/components/metricas/departamento";
import { Tablero } from "@/components/tablero";
import { nuevaTarea } from "@/components/tareas/nueva";
import { Cabecera } from "@/components/ui";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { useTareas } from "@/lib/datos/tareas";
import type { Departamento } from "@/lib/tipos";
import { cuenta } from "@/lib/formato";

// Departamento (maqueta 1828-1847): cabecera con métricas y misión, pestañas y subáreas.
// La pestaña va en la dirección (?pestana=calendario) para poder enlazarla desde otras pantallas.
export default function Pagina({ params, searchParams }: PageProps<"/departamento/[d]">) {
  const { d } = use(params);
  const { pestana: p } = use(searchParams);
  const router = useRouter();
  const { tareas } = useTareas();
  const [subElegida, setSubElegida] = useState<Partial<Record<Departamento, string>>>({});
  if (!(d in DEPARTAMENTOS)) notFound();
  const dep = d as Departamento;
  const pestana: Pestana = pestanasDe(dep).some(([k]) => k === p) ? (p as Pestana) : "tablero";
  const todas = tareas.filter((t) => t.departamento === dep);
  const sub = subElegida[dep] ?? "todas";
  const ts = sub === "todas" ? todas : todas.filter((t) => t.subarea === sub);
  const elegir = (s: string) => setSubElegida((x) => ({ ...x, [dep]: s }));

  const accion = conSubareas(pestana)
    ? <button className="btn-primario !px-3 !py-[7px] text-[12.5px]" onClick={() => nuevaTarea({ departamento: dep, ...(sub !== "todas" ? { subarea: sub } : {}) })}><Plus className="h-4 w-4" />Nueva tarea</button>
    : pestana === "documentos"
      ? <button className="btn-primario !px-3 !py-[7px] text-[12.5px]" onClick={() => subirDoc(dep)}><Plus className="h-4 w-4" />Añadir documento</button>
      : null;

  return (
    <div>
      <Cabecera titulo={DEPARTAMENTOS[dep].nombre} subtitulo={`${cuenta(todas.length, "tarea", "tareas")} del departamento`} />
      <BandaMetricas d={dep} />
      <Mision d={dep} />
      <BarraPestanas d={dep} pestana={pestana} alCambiar={(k) => router.replace(`/departamento/${dep}${k === "tablero" ? "" : `?pestana=${k}`}`, { scroll: false })} accion={accion}>
        {conSubareas(pestana) && <Subareas d={dep} todas={todas} sub={sub} alElegir={elegir} />}
      </BarraPestanas>
      {pestana === "calendario" ? <Calendario d={dep} tareas={ts} sub={sub} />
        : pestana === "lista" ? <Lista tareas={ts} />
        : pestana === "metricas" ? <MetricasDepartamento d={dep} />
        : pestana === "documentos" ? <Documentos d={dep} />
        : pestana === "herramientas" ? <Herramientas d={dep} />
        : pestana === "marca" ? <Marca />
        : <Tablero tareas={ts} />}
    </div>
  );
}
