"use client";
// HUECO (Tarea 2): lo rellena el agente B (tema claro u oscuro con la cookie eternity_tema). Ahora es solo el botón.
import { Sun } from "lucide-react";

export function Tema() {
  return (
    <button className="vidrio relative grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[14px] border border-borde hover:bg-panel-2" aria-label="Cambiar tema claro u oscuro">
      <Sun className="h-[18px] w-[18px]" />
    </button>
  );
}
