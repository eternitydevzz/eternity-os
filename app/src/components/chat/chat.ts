// Piezas puras del chat (maqueta 2418-2431). Sin red; con tests en tests/unit/chat.test.ts.
import { CANALES } from "@/lib/constantes";
import { corto, dmId } from "@/lib/formato";
import type { ClavePersona } from "@/lib/tipos";

export const REAC = { visto: ["eye", "Visto"], hecho: ["check-check", "Hecho"], ok: ["thumbs-up", "De acuerdo"] } as const;
export type Reaccion = keyof typeof REAC;
export type Trozo = { tipo: "texto" | "mencion" | "tarea"; v: string };

// Los 6 canales de todos y un mensaje directo con cada otra persona (personas: todas, en orden)
export const canalesDe = (yo: ClavePersona, personas: ClavePersona[]): string[] =>
  [...CANALES.map(([c]) => c), ...personas.filter((k) => k !== yo).map((k) => dmId(yo, k))];

export const esDirecto = (canal: string) => canal.startsWith("dm:");
export const miembrosDe = (canal: string, personas: ClavePersona[]): ClavePersona[] =>
  esDirecto(canal) ? canal.slice(3).split("-") : personas;
export const otroDe = (canal: string, yo: ClavePersona, personas: ClavePersona[]) => miembrosDe(canal, personas).find((k) => k !== yo) ?? yo;

// Parte el texto en trozos: menciones (@Nombre) y códigos de tarea (M10, V3…). El HTML se queda como texto:
// cada trozo se pinta como texto de React, nunca como HTML.
const RE = /@(\p{L}+)|(?<![\p{L}\d])([MVDF]\d+)(?![\p{L}\d])/gu;
export function trozos(texto: string): Trozo[] {
  const xs: Trozo[] = [];
  let desde = 0;
  for (const m of texto.matchAll(RE)) {
    if (m.index > desde) xs.push({ tipo: "texto", v: texto.slice(desde, m.index) });
    xs.push(m[1] ? { tipo: "mencion", v: m[1] } : { tipo: "tarea", v: m[2] });
    desde = m.index + m[0].length;
  }
  if (desde < texto.length) xs.push({ tipo: "texto", v: texto.slice(desde) });
  return xs;
}

// «14:05» si es de hoy; si no, «12 nov · 14:05»
export function horaMsg(iso: string): string {
  const d = new Date(iso);
  const hm = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? hm : `${corto(d)} · ${hm}`;
}
