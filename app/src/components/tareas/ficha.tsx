"use client";
// HUECO (Tarea 2): lo rellena el agente A. Firma final: abrirTarea(id) y <FichaTarea /> (ya montada en (panel)/layout.tsx).
import { toast } from "@/components/toasts";

export function abrirTarea(id: string): void {
  toast(`La ficha de ${id} llega pronto`);
}

// Aquí se dibuja la ficha cuando alguien llama a abrirTarea (está montada una sola vez, en el layout)
export function FichaTarea() {
  return null;
}
