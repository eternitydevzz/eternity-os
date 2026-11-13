"use client";
// HUECO (Tarea 2): lo rellena el agente A. Firma final: nuevaTarea(pre?) y <VentanaNuevaTarea /> (ya montada en (panel)/layout.tsx).
import { toast } from "@/components/toasts";
import type { Tarea } from "@/lib/tipos";

export function nuevaTarea(pre?: Partial<Tarea>): void {
  void pre;
  toast("Crear tareas llega pronto");
}

// Aquí se dibuja la ventana de nueva tarea cuando alguien llama a nuevaTarea (montada una sola vez, en el layout)
export function VentanaNuevaTarea() {
  return null;
}
