"use client";
// HUECO (Tarea 2): lo rellena el agente C. Lo reutiliza el agente E en Recursos › Documentos.
import { EnConstruccion } from "@/components/vacio";
import type { Departamento } from "@/lib/tipos";

export function Documentos({ d }: { d: Departamento | null }) {
  void d;
  return <EnConstruccion />;
}
