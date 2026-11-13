import { Icono } from "@/components/icono";
import { TONOS, type Tono } from "@/components/ui";
import { DEPARTAMENTOS, PRIORIDADES } from "@/lib/constantes";
import type { Departamento } from "@/lib/tipos";

export function ChipDepartamento({ d }: { d: Departamento }) {
  const x = DEPARTAMENTOS[d];
  return <span className={`chip ${TONOS[x.tono as Tono]}`}><Icono nombre={x.icono} className="h-[13px] w-[13px]" />{x.nombre}</span>;
}

export function ChipPrioridad({ p }: { p: 1 | 2 | 3 }) {
  const [nombre, tono, icono] = PRIORIDADES[p];
  return (
    <span className={`chip ${TONOS[tono as Tono | "neutro"]}`} title={`Prioridad ${nombre.toLowerCase()}`}>
      <Icono nombre={icono} className="h-[13px] w-[13px]" />{nombre}
    </span>
  );
}
