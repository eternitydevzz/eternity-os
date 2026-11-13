// Orden y tipos de los documentos (maqueta 1085, 2350-2361). Puro: sin red.
import { File, FileText, FileType, Folder, Link, NotebookText, PlayCircle, Presentation, Sheet, type LucideIcon } from "lucide-react";
import { docTipoDe, type TipoDoc } from "@/lib/formato";

// [nombre, clase de fondo del icono (token de marca, sin hex sueltos), icono]
export const DOC_TIPO: Record<TipoDoc, [string, string, LucideIcon]> = {
  doc: ["Google Docs", "bg-morado", FileText],
  sheet: ["Google Sheets", "bg-ok", Sheet],
  slide: ["Google Slides", "bg-oro", Presentation],
  carpeta: ["Carpeta de Drive", "bg-texto-3", Folder],
  archivo: ["Archivo de Drive", "bg-ok", File],
  notion: ["Notion", "bg-texto-2", NotebookText],
  video: ["Vídeo", "bg-mal", PlayCircle],
  pdf: ["PDF", "bg-primario", FileType],
  link: ["Enlace web", "bg-texto-3", Link],
};
export const tipoDoc = (url: string) => DOC_TIPO[docTipoDe(url)];

export const ORDENES = { az: "Nombre (A → Z)", za: "Nombre (Z → A)", rec: "Más recientes", tipo: "Tipo de archivo", quien: "Responsable" } as const;
export type Orden = keyof typeof ORDENES;

type Doc = { n: string; fav?: boolean; act?: string; url?: string; q?: string };

// Los favoritos siempre van primero; después, según el modo. `nombreDe` da el nombre del responsable (modo «quien»).
export function ordenarDocs<T extends Doc>(xs: T[], modo: Orden, nombreDe: (q: string) => string = (q) => q): T[] {
  const nom = (a: T, b: T) => a.n.localeCompare(b.n, "es", { sensitivity: "base", numeric: true });
  const por: Record<Orden, (a: T, b: T) => number> = {
    az: nom,
    za: (a, b) => nom(b, a),
    rec: (a, b) => (b.act ?? "").localeCompare(a.act ?? "") || nom(a, b),
    tipo: (a, b) => tipoDoc(a.url ?? "")[0].localeCompare(tipoDoc(b.url ?? "")[0], "es") || nom(a, b),
    quien: (a, b) => nombreDe(a.q ?? "").localeCompare(nombreDe(b.q ?? ""), "es") || nom(a, b),
  };
  return [...xs].sort((a, b) => Number(!!b.fav) - Number(!!a.fav) || por[modo](a, b));
}
