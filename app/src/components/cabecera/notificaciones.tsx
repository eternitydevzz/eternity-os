"use client";
// HUECO (Tarea 2): lo rellena el agente B (panel de notificaciones en vivo). Ahora es solo el botón.
import { Bell } from "lucide-react";

export function Notificaciones() {
  return (
    <button className="vidrio relative grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[14px] border border-borde hover:bg-panel-2" aria-label="Notificaciones">
      <Bell className="h-[18px] w-[18px]" />
    </button>
  );
}
