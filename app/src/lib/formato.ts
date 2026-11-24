// Formato de fechas, números y enlaces (maqueta 1067-1091, 1890, 2051, 2422). Puro: sin red.
import type { ClavePersona } from "@/lib/tipos";

const MES_C = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const p2 = (n: number) => String(n).padStart(2, "0");

// «16 nov»
export const corto = (fecha: Date | string) => {
  const d = typeof fecha === "string" ? desdeIso(fecha) : fecha;
  return `${d.getDate()} ${MES_C[d.getMonth()]}`;
};
// «lunes, 16 de noviembre»
export const diaLargo = (iso: string) => {
  const d = desdeIso(iso);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
};
// A mediodía para que el huso horario no cambie el día
export const desdeIso = (iso: string) => new Date(iso.slice(0, 10) + "T12:00");
export const isoDe = (fecha: Date) => `${fecha.getFullYear()}-${p2(fecha.getMonth() + 1)}-${p2(fecha.getDate())}`;
// "always": en español 1183 saldría sin punto
export const entero = (n: number) => Math.round(n).toLocaleString("es-ES", { useGrouping: "always" });
export const dinero = (n: number) =>
  n < 10 ? `${n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $` : `${entero(n)} $`;

export const dmId = (a: ClavePersona, b: ClavePersona) => "dm:" + [a, b].sort().join("-");

// Vale cualquier link: los de Google y unos pocos conocidos llevan su icono; el resto sale como «Enlace web»
export type TipoDoc = "doc" | "sheet" | "slide" | "carpeta" | "archivo" | "notion" | "video" | "pdf" | "link";
export const docTipoDe = (url: string): TipoDoc =>
  /docs\.google\.com\/document/i.test(url) ? "doc"
  : /docs\.google\.com\/spreadsheets/i.test(url) ? "sheet"
  : /docs\.google\.com\/presentation/i.test(url) ? "slide"
  : /drive\.google\.com\/drive\/(u\/\d+\/)?folders/i.test(url) ? "carpeta"
  : /drive\.google\.com\//i.test(url) ? "archivo"
  : /notion\.(so|site)/i.test(url) ? "notion"
  : /loom\.com|youtu\.?be|vimeo\.com/i.test(url) ? "video"
  : /\.pdf($|[?#])/i.test(url) ? "pdf"
  : "link";
export const tipoDe = (url: string): "loom" | "drive" | "video" =>
  /loom\.com/i.test(url) ? "loom" : /drive\.google|docs\.google/i.test(url) ? "drive" : "video";

// Enlaces guardados: solo https (así un «javascript:» nunca llega a un href)
export const urlSegura = (url: string) => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

// Orden de las personas: primero C, J, T (los de siempre) y después las nuevas por letra
const ORDEN_EQUIPO = ["C", "J", "T"];
export const ordenClaves = (claves: string[]) =>
  [...claves].sort((a, b) => ((ORDEN_EQUIPO.indexOf(a) + 1 || 99) - (ORDEN_EQUIPO.indexOf(b) + 1 || 99)) || a.localeCompare(b));

// Clave para una persona nueva: la primera letra de su nombre que esté libre (Jordi con J ocupada → O); si no, cualquiera libre
export function claveLibre(nombre: string, usadas: string[]): string | null {
  const del_nombre = normalizar(nombre).toUpperCase().replace(/[^A-Z]/g, "");
  return [...del_nombre, ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((l) => !usadas.includes(l)) ?? null;
}

// Quita acentos y mayúsculas (para buscar)
export const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// «1 tarea» / «3 tareas»
export const cuenta = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// Link pegado a mano: si no lleva «https://», se le pone; tiene que pasar urlSegura y tener dominio. URL limpia o null.
export function urlValida(texto: string): string | null {
  const s = texto.trim();
  const url = /^[a-z][\w+.-]*:/i.test(s) ? s : `https://${s}`;
  return urlSegura(url) && new URL(url).hostname.includes(".") ? new URL(url).href : null;
}
