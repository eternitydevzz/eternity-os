"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { BandaMetricas } from "@/components/metricas/banda";
import { MetricasDepartamento } from "@/components/metricas/departamento";
import { Tablero } from "@/components/tablero";
import { Cabecera } from "@/components/ui";
import { DEPARTAMENTOS } from "@/lib/constantes";
import { useTareas } from "@/lib/datos/tareas";
import type { Departamento } from "@/lib/tipos";

// Departamento (maqueta 1828-1847). Por ahora solo la pestaña Tablero; las demás pestañas las añade el agente C.
export default function Pagina({ params }: PageProps<"/departamento/[d]">) {
  const { d } = use(params);
  const { tareas } = useTareas();
  if (!(d in DEPARTAMENTOS)) notFound();
  const dep = d as Departamento;
  const todas = tareas.filter((t) => t.departamento === dep);
  return (
    <div className="space-y-5">
      <Cabecera titulo={DEPARTAMENTOS[dep].nombre} subtitulo={`${todas.length} tareas del departamento`} />
      <BandaMetricas d={dep} />
      <Tablero tareas={todas} />
      <MetricasDepartamento d={dep} />
    </div>
  );
}
