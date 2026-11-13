// Piezas puras de las métricas de departamento (maqueta 1890-1896). Con tests: tests/unit/metricas.test.ts.
import { METRICAS } from "@/lib/constantes";
import { entero } from "@/lib/formato";
import type { Departamento } from "@/lib/tipos";

// Cambio frente al periodo anterior. Sin dato anterior (o en 0) no hay comparación.
export function diferencia(actual: number | null, anterior: number | null, sentido: "" | "inv" | "neutro"): { pct: number; bueno: boolean | null } | null {
  if (actual === null || anterior === null || anterior === 0) return null;
  const pct = Math.round(((actual - anterior) / anterior) * 100);
  const sube = actual >= anterior;
  return { pct, bueno: sentido === "neutro" ? null : sentido === "inv" ? !sube : sube };
}

// Como mkFmt de la maqueta: % redondeado, $ con 2 decimales si es menos de 10, el resto entero. Sin dato: «Sin datos».
export function formatoMetrica(k: string, v: number | null): string {
  if (v === null) return "Sin datos";
  const u = METRICAS[k]?.[1];
  if (u === "%") return `${Math.round(v * 100)} %`;
  if (u !== "$") return entero(v);
  return v < 10 ? `${v.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $` : `${entero(v)} $`;
}

// Fecha AAAA-MM-DD de hace n días (0 = hoy), en hora local del navegador
export function haceDias(n: number, desde = new Date()): string {
  const d = new Date(desde);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Las 3 metas de la semana por defecto (maqueta 1903-1908); el administrador las cambia (elemento `meta_semana`).
// La de reels no sale de una métrica (clave null): se enseña sin progreso.
export const METAS_INICIALES: Record<Departamento, [texto: string, clave: string | null, objetivo: number][]> = {
  mk: [["Coste por lead en 3 $ o menos", "cpl", 3], ["350 leads esta semana", "leads", 350], ["20 reels del lanzamiento", null, 20]],
  ve: [["100 agendas esta semana", "agendas", 100], ["25 ventas cerradas", "cierres", 25], ["Cerrar el 45 % de los que asisten", "tcierre", 0.45]],
  de: [["Cerrar 28 tareas", "tcerr", 28], ["20 despliegues", "desp", 20], ["5 fallos nuevos o menos", "fnuevos", 5]],
  fu: [["35 alumnos nuevos", "altas", 35], ["800 lecciones completadas", "lecciones", 800], ["Resolver el 95 % de las consultas", "tresuelta", 0.95]],
};

// Progreso de una meta con el valor de los últimos 7 días (maqueta 1916-1918). p de 0 a 1.
export function progresoMeta(k: string | null, obj: number, v: number | null): { p: number; texto: string } {
  if (!k || v === null) return { p: 0, texto: "Sin datos" };
  const inv = METRICAS[k]?.[2] === "inv";
  const p = Math.min(1, inv ? (v === 0 ? 1 : obj / v) : v / obj);
  return { p, texto: inv || METRICAS[k]?.[1] === "%" ? `${formatoMetrica(k, v)} ahora` : `${formatoMetrica(k, v)} de ${formatoMetrica(k, obj)}` };
}

// Texto de una meta al elegirla en Administración (maqueta 2662)
export const textoMeta = (k: string, obj: number) => `${METRICAS[k][0]}: ${formatoMetrica(k, obj)}${METRICAS[k][2] === "inv" ? " o menos" : ""}`;

// Techo «bonito» del eje del gráfico (maqueta 1990)
export const techo = (v: number) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return (Math.ceil((v / p) * 2) / 2) * p;
};
