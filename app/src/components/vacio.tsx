import type { ReactNode } from "react";
import { Icono } from "@/components/icono";

// Hueco sin datos (maqueta 1109)
export function Vacio({ icono, texto, boton }: { icono: string; texto: string; boton?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-2.5 py-[34px] text-center text-[13px] text-texto-3">
      <Icono nombre={icono} className="h-[26px] w-[26px] opacity-60" />
      <span>{texto}</span>
      {boton}
    </div>
  );
}
