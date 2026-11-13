// Reglas de las dailys (maqueta 2481-2483 y 2585-2588). Puro: sin red.
import { desdeIso, normalizar } from "@/lib/formato";
import type { Acuerdo, ClavePersona, ConfigDailys, Perfil } from "@/lib/tipos";

export const laborable = (iso: string) => {
  const d = desdeIso(iso).getDay();
  return d >= 1 && d <= 5;
};
export const tocaDaily = (iso: string, cfg: ConfigDailys): boolean => laborable(iso) && !cfg.canceladas.includes(iso);
export const horaDaily = (iso: string, cfg: ConfigDailys): string => cfg.horas[iso] || cfg.hora;

// Un acuerdo por línea; si empieza por @Nombre (sin acentos ni mayúsculas) es de esa persona, si no, mío
export function acuerdosDe(texto: string, perfiles: Record<ClavePersona, Perfil>, yo: ClavePersona): Acuerdo[] {
  return texto.split("\n").map((x) => x.trim()).filter(Boolean).map((linea) => {
    const k = (Object.keys(perfiles) as ClavePersona[])
      .find((k) => normalizar(linea).startsWith("@" + normalizar(perfiles[k].nombre.split(" ")[0])));
    return { t: k ? linea.replace(/^@\S+\s*/, "") : linea, q: k ?? yo, tarea: "" };
  });
}
