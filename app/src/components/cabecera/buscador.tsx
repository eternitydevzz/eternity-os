"use client";
// HUECO (Tarea 2): lo rellena el agente B (buscador ⌘K). Ahora es solo el botón, sin función.
import { Search } from "lucide-react";

export function Buscador() {
  return (
    <button className="vidrio flex h-[42px] items-center gap-2.5 rounded-[14px] border border-borde pl-3.5 pr-2.5 text-texto-3 min-[1181px]:min-w-[220px]" aria-label="Buscar (⌘K)">
      <Search className="h-[18px] w-[18px]" />
      <span className="hidden flex-1 text-left min-[1181px]:inline">Buscar…</span>
      <kbd className="hidden rounded-md border border-borde px-1.5 text-[11px] min-[1181px]:inline">⌘K</kbd>
    </button>
  );
}
