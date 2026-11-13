// Fases de un lanzamiento, calculadas de sus fechas (maqueta 2058-2062). Puro: sin red.
// Cada fase: [nombre, desde (null = sin límite), hasta], las dos fechas incluidas y en AAAA-MM-DD.
import { desdeIso, isoDe } from "@/lib/formato";

export type Fase = [nombre: string, desde: string | null, hasta: string];

export const masDias = (iso: string, n: number) => {
  const d = desdeIso(iso);
  d.setDate(d.getDate() + n);
  return isoDe(d);
};

export function fasesDe(ini: string, fin: string): Fase[] {
  return [
    ["Preparación", null, masDias(ini, -8)],
    ["Calentamiento", masDias(ini, -7), masDias(ini, -1)],
    ["En directo", ini, fin],
    ["Cierre", masDias(fin, 1), masDias(fin, 3)],
  ];
}

export const enRango = (f: Fase, iso: string | null | undefined) => !!iso && (!f[1] || iso >= f[1]) && iso <= f[2];
