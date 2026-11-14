// Buscador ⌘K (maqueta 2846-2861 y 2876-2879): qué se puede buscar y cómo se filtra. Puro: sin red.
import { DEPARTAMENTOS, ESTADOS, SECCIONES } from "@/lib/constantes";
import { corto, docTipoDe, normalizar, type TipoDoc } from "@/lib/formato";
import type { Daily, Documento, Elemento, Landing, Lanzamiento, Pieza, Sistema, Sop, Tarea } from "@/lib/tipos";

// Qué pasa al elegirlo: abrir la ficha de una tarea, ir a una ruta de la app o abrir un enlace https
export type Resultado = { g: string; id: string; n: string; sub?: string; i: string; tarea?: string; ruta?: string; url?: string };

export type Fuentes = {
  esAdmin?: boolean;
  tareas?: (Pick<Tarea, "id" | "titulo"> & Partial<Tarea>)[];
  sops?: Elemento<Sop>[];
  piezas?: Elemento<Pieza>[];
  lanzamientos?: Elemento<Lanzamiento>[];
  documentos?: Elemento<Documento>[];
  dailys?: Elemento<Daily>[];
  landings?: Elemento<Landing>[];
  sistemas?: Elemento<Sistema>[];
};

const TIPO_SOP: Record<Sop["tipo"], string> = { loom: "Loom", video: "Vídeo", drive: "Drive" };
const CANAL_PIEZA: Record<Pieza["canal"], [string, string]> = { historias: ["Historias", "smartphone"], reels: ["Reels", "clapperboard"], whatsapp: ["WhatsApp", "message-circle"], nota: ["Nota", "sticky-note"] };
const TIPO_DOC: Record<TipoDoc, [string, string]> = {
  doc: ["Google Docs", "file-text"], sheet: ["Google Sheets", "sheet"], slide: ["Google Slides", "presentation"], carpeta: ["Carpeta de Drive", "folder"],
  archivo: ["Archivo de Drive", "file"], notion: ["Notion", "notebook-text"], video: ["Vídeo", "play-circle"], pdf: ["PDF", "file-type"], link: ["Enlace web", "link"],
};
const dep = (d?: string) => (d && d in DEPARTAMENTOS ? DEPARTAMENTOS[d as keyof typeof DEPARTAMENTOS] : null);

// Todo lo que se puede buscar, en el orden de los grupos de la maqueta
export function elementos(f: Fuentes): Resultado[] {
  const lanz = Object.fromEntries((f.lanzamientos ?? []).map((l) => [l.id, l.datos.n]));
  return [
    ...SECCIONES.filter((s) => s.g !== "oculto" && (!s.soloAdmin || f.esAdmin)).map((s) => ({ g: "Ir a", id: s.k, n: s.n, i: s.i, ruta: s.ruta })),
    ...(f.tareas ?? []).map((t) => ({
      g: "Tareas", id: t.id, n: `${t.id} · ${t.titulo}`, i: dep(t.departamento)?.icono ?? "list-checks", tarea: t.id,
      sub: [dep(t.departamento)?.nombre, t.estado && ESTADOS[t.estado]].filter(Boolean).join(" · "),
    })),
    ...(f.sops ?? []).map((s) => ({ g: "SOPs", id: s.id, n: s.datos.n, sub: [dep(s.datos.d)?.nombre, TIPO_SOP[s.datos.tipo]].filter(Boolean).join(" · "), i: "book-open", ruta: "/sops" })),
    ...(f.piezas ?? []).map((z) => ({
      g: "Lanzamientos", id: z.id, n: z.datos.t, i: CANAL_PIEZA[z.datos.canal]?.[1] ?? "rocket", ruta: "/lanzamientos",
      sub: [lanz[z.datos.l], CANAL_PIEZA[z.datos.canal]?.[0], z.datos.f && corto(z.datos.f)].filter(Boolean).join(" · "),
    })),
    ...(f.documentos ?? []).map((x) => ({
      g: "Documentos", id: x.id, n: x.datos.n, i: TIPO_DOC[docTipoDe(x.datos.url)][1], url: x.datos.url,
      sub: [dep(x.datos.d)?.nombre, TIPO_DOC[docTipoDe(x.datos.url)][0]].filter(Boolean).join(" · "),
    })),
    ...(f.dailys ?? []).map((y) => ({ g: "Dailys", id: y.id, n: `Daily del ${corto(y.datos.f)}`, sub: y.datos.resumen, i: "video", ruta: "/dailys" })),
    ...(f.landings ?? []).map((l) => ({ g: "Landings", id: l.id, n: l.datos.n, sub: l.datos.tag, i: "layout-template", ruta: "/recursos" })),
    ...(f.sistemas ?? []).map((s) => ({ g: "Sistemas", id: s.id, n: s.datos.n, sub: s.datos.d, i: "layout-grid", ruta: "/sistemas" })),
  ];
}

// Todas las palabras tienen que estar en el nombre o el detalle (sin acentos ni mayúsculas); como mucho 6 por grupo
export function buscar(texto: string, fuentes: Fuentes): Resultado[] {
  const palabras = normalizar(texto.trim()).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  const lista = elementos(fuentes).filter((x) => palabras.every((p) => normalizar(x.n + " " + (x.sub ?? "")).includes(p)));
  const grupos = [...new Set(lista.map((x) => x.g))];
  return grupos.flatMap((g) => lista.filter((x) => x.g === g).slice(0, 6));
}
