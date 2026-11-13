import type { ReactNode } from "react";
import { Construction } from "lucide-react";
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

// Pantalla que aún no está hecha. Se borra en la Tarea 11 (no puede quedar ninguna).
export function EnConstruccion() {
  return (
    <div className="tarjeta flex flex-col items-center gap-3 px-4 py-16 text-center text-texto-3">
      <Construction className="h-8 w-8 opacity-60" aria-hidden="true" />
      <span className="text-sm">En construcción</span>
    </div>
  );
}
