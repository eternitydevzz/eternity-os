// Menciones con @ y numeración de tareas. Puro: sin red. Tests: tests/unit/tareas.test.ts.
import { DEPARTAMENTOS } from "@/lib/constantes";
import { normalizar } from "@/lib/formato";
import type { ClavePersona, Departamento, Perfil } from "@/lib/tipos";

// Como en la maqueta (1522): «@José» en el texto, sin mirar acentos ni mayúsculas
export function mencionados(texto: string, perfiles: Record<ClavePersona, Perfil>): ClavePersona[] {
  const t = normalizar(texto);
  return (Object.keys(perfiles) as ClavePersona[]).filter((k) => t.includes("@" + normalizar(perfiles[k].nombre.split(" ")[0])));
}

// Letra del departamento + el número más alto que ya tiene + 1 (maqueta 1555-1556)
export function siguienteId(d: Departamento, ids: string[]): string {
  const letra = DEPARTAMENTOS[d].letra;
  const nums = ids.filter((id) => new RegExp(`^${letra}\\d+$`).test(id)).map((id) => Number(id.slice(1)));
  return letra + (Math.max(0, ...nums) + 1);
}
