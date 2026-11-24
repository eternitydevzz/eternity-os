// Reglas puras de Recursos (sin red). Aquí y no en lib/claves.ts porque ese archivo es "use server"
// y Next solo deja exportar funciones async desde él.
import type { ClavePersona } from "@/lib/tipos";

export const puedeVer = (clave: ClavePersona, quienVe: ClavePersona[]) => quienVe.includes(clave);

// «Quién la ve» siempre incluye a quien guarda (contracts/servidor-y-conexiones.md); solo personas que existen
// (todas: las claves de perfiles, en orden), en ese orden y sin repetir
export const quienVeAlGuardar = (quienVe: ClavePersona[], yo: ClavePersona, todas: ClavePersona[]) =>
  todas.filter((k) => k === yo || quienVe.includes(k));

// «hoy», «ayer», «hace 3 días», «hace 2 semanas», «hace 1 mes» (columna «Actualizada», maqueta 885-890)
export function haceCuanto(iso: string, ahora = new Date()) {
  const dia = (f: Date) => Date.UTC(f.getFullYear(), f.getMonth(), f.getDate());
  const d = Math.round((dia(ahora) - dia(new Date(iso))) / 86_400_000);
  if (d <= 0) return "hoy";
  if (d === 1) return "ayer";
  if (d < 7) return `hace ${d} días`;
  if (d < 30) return `hace ${Math.floor(d / 7)} semana${d < 14 ? "" : "s"}`;
  const m = Math.floor(d / 30);
  if (m < 12) return `hace ${m} ${m === 1 ? "mes" : "meses"}`;
  const a = Math.floor(d / 365);
  return `hace ${a} año${a === 1 ? "" : "s"}`;
}

// Carpetas de Recursos: pone `id` en la carpeta `destino` ("" = sin carpeta) y lo saca de las demás
export const conMovido = <C extends { id: string; datos: { dentro: string[] } }>(lista: C[], id: string, destino: string): C[] =>
  lista.map((c) => {
    const sin = c.datos.dentro.filter((x) => x !== id);
    return { ...c, datos: { ...c.datos, dentro: c.id === destino ? [...sin, id] : sin } };
  });
